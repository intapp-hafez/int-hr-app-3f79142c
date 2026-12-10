-- Migration: 20261210140000_midnight_auto_checkout_cron.sql
-- Description: Database-level midnight auto-checkout function & pg_cron schedule (Africa/Cairo UTC+2)

CREATE OR REPLACE FUNCTION public.run_midnight_auto_checkout()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_enabled boolean;
  v_tz text;
  v_local_today date;
  v_target_date date;
  v_checkout_ts timestamptz;
  v_inserted_run_id uuid;
  v_emp_ids uuid[];
  v_count integer := 0;
BEGIN
  SELECT auto_checkout_at_midnight, COALESCE(NULLIF(timezone, ''), 'Africa/Cairo')
  INTO v_enabled, v_tz
  FROM public.attendance_automation_settings
  WHERE id = 1;

  IF NOT COALESCE(v_enabled, false) THEN
    RETURN jsonb_build_object('ran', false, 'reason', 'disabled');
  END IF;

  v_local_today := (now() AT TIME ZONE v_tz)::date;
  v_target_date := v_local_today - 1;

  -- Idempotency lock: one run per local calendar date
  INSERT INTO public.auto_checkout_runs (run_date, timezone, checked_out_count, employee_ids)
  VALUES (v_target_date, v_tz, 0, ARRAY[]::uuid[])
  ON CONFLICT (run_date) DO NOTHING
  RETURNING id INTO v_inserted_run_id;

  IF v_inserted_run_id IS NULL THEN
    RETURN jsonb_build_object('ran', false, 'reason', 'already_ran_for_date', 'target_date', v_target_date);
  END IF;

  -- 23:59:59 of target_date in target timezone (e.g. Africa/Cairo)
  v_checkout_ts := ((v_target_date::text || ' 23:59:59')::timestamp AT TIME ZONE v_tz);

  WITH updated AS (
    UPDATE public.attendance
    SET
      out_time = v_checkout_ts,
      note = CASE
        WHEN NULLIF(BTRIM(COALESCE(note, '')), '') IS NOT NULL
          THEN BTRIM(note) || ' | System Midnight Checkout'
        ELSE 'System Midnight Checkout'
      END
    WHERE date = v_target_date
      AND in_time IS NOT NULL
      AND out_time IS NULL
    RETURNING employee_id
  )
  SELECT COALESCE(array_agg(employee_id), ARRAY[]::uuid[]), COUNT(*)::integer
  INTO v_emp_ids, v_count
  FROM updated;

  UPDATE public.auto_checkout_runs
  SET checked_out_count = v_count,
      employee_ids = v_emp_ids
  WHERE id = v_inserted_run_id;

  UPDATE public.attendance_automation_settings
  SET last_run_date = v_target_date,
      last_run_at = now(),
      last_run_count = v_count
  WHERE id = 1;

  INSERT INTO public.security_audit_events (kind, severity, path, detail)
  VALUES (
    'system_midnight_checkout',
    'info',
    'pg_cron:midnight-auto-checkout',
    jsonb_build_object(
      'marker', 'System Midnight Checkout',
      'run_date', v_target_date,
      'timezone', v_tz,
      'checkout_time', v_checkout_ts,
      'checked_out_count', v_count,
      'employee_ids', v_emp_ids
    )
  );

  RETURN jsonb_build_object(
    'ran', true,
    'target_date', v_target_date,
    'timezone', v_tz,
    'checked_out_count', v_count
  );
END;
$$;

-- Schedule via pg_cron every 5 minutes if pg_cron extension is available
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'midnight-auto-checkout') THEN
      PERFORM cron.unschedule('midnight-auto-checkout');
    END IF;
    PERFORM cron.schedule(
      'midnight-auto-checkout',
      '*/5 * * * *',
      'SELECT public.run_midnight_auto_checkout();'
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron scheduling skipped: %', SQLERRM;
END;
$$;
