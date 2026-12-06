-- Migration: 20261206123000_trip_allowance_suite.sql
-- Description: Full Trip Allowance Management schema (settings, daily/period records, and audit timeline)

-- 1. Global Trip Allowance Policy & Rules (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.trip_allowance_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  auto_detection_enabled boolean NOT NULL DEFAULT true,
  excluded_governorates text[] NOT NULL DEFAULT ARRAY['Cairo', 'Giza'],
  eligible_positions text[] NOT NULL DEFAULT ARRAY['Drivers', 'Technicians', 'Engineers', 'Project Directors'],
  position_rates jsonb NOT NULL DEFAULT '{"Drivers": 250, "Technicians": 300, "Engineers": 450, "Project Directors": 600}'::jsonb,
  location_specific_rate_enabled boolean NOT NULL DEFAULT true,
  max_daily_allowance numeric NOT NULL DEFAULT 1000,
  min_working_hours numeric NOT NULL DEFAULT 8,
  weekend_allowance_enabled boolean NOT NULL DEFAULT true,
  public_holiday_allowance_enabled boolean NOT NULL DEFAULT true,
  approval_requirement text NOT NULL DEFAULT 'mandatory' CHECK (approval_requirement IN ('mandatory', 'optional')),
  payroll_integration_enabled boolean NOT NULL DEFAULT true,
  effective_date date NOT NULL DEFAULT CURRENT_DATE,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.trip_allowance_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 2. Trip Allowance Records (auto-detected from GPS attendance or manual)
CREATE TABLE IF NOT EXISTS public.trip_allowance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_code text NOT NULL UNIQUE,
  employee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attendance_id uuid REFERENCES public.attendance(id) ON DELETE SET NULL,
  governorate text NOT NULL,
  project_site text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  attendance_date date NOT NULL,
  check_in_time timestamptz,
  check_out_time timestamptz,
  check_in_lat double precision,
  check_in_lng double precision,
  check_out_lat double precision,
  check_out_lng double precision,
  gps_accuracy_m double precision,
  gps_verified boolean NOT NULL DEFAULT true,
  trip_days integer NOT NULL DEFAULT 1 CHECK (trip_days >= 1),
  daily_rate_egp numeric NOT NULL DEFAULT 0 CHECK (daily_rate_egp >= 0),
  total_egp numeric NOT NULL DEFAULT 0 CHECK (total_egp >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'adjusted', 'paid')),
  rejection_reason text,
  decided_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_trip_allowance_records_date
  ON public.trip_allowance_records(attendance_date DESC);

CREATE INDEX IF NOT EXISTS idx_trip_allowance_records_status
  ON public.trip_allowance_records(status, attendance_date DESC);

CREATE INDEX IF NOT EXISTS idx_trip_allowance_records_emp
  ON public.trip_allowance_records(employee_id, attendance_date DESC);

-- 3. Per-record Approval & Audit History
CREATE TABLE IF NOT EXISTS public.trip_allowance_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES public.trip_allowance_records(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  title text NOT NULL,
  subtitle text,
  tone text NOT NULL DEFAULT 'blue',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trip_allowance_audit_record
  ON public.trip_allowance_audit_logs(record_id, created_at ASC);

-- Enable RLS
ALTER TABLE public.trip_allowance_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_allowance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_allowance_audit_logs ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, INSERT, UPDATE ON public.trip_allowance_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_allowance_records TO authenticated;
GRANT SELECT, INSERT ON public.trip_allowance_audit_logs TO authenticated;

-- RLS Policies: Settings
DROP POLICY IF EXISTS "trip_settings_select_auth" ON public.trip_allowance_settings;
CREATE POLICY "trip_settings_select_auth" ON public.trip_allowance_settings
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "trip_settings_manage_admin_hr" ON public.trip_allowance_settings;
CREATE POLICY "trip_settings_manage_admin_hr" ON public.trip_allowance_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));

-- RLS Policies: Records
DROP POLICY IF EXISTS "trip_records_select_authorized" ON public.trip_allowance_records;
CREATE POLICY "trip_records_select_authorized" ON public.trip_allowance_records
  FOR SELECT TO authenticated
  USING (
    employee_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'hr')
    OR public.has_role(auth.uid(), 'finance')
    OR public.has_role(auth.uid(), 'manager')
  );

DROP POLICY IF EXISTS "trip_records_manage_admin_hr_finance" ON public.trip_allowance_records;
CREATE POLICY "trip_records_manage_admin_hr_finance" ON public.trip_allowance_records
  FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'hr')
    OR public.has_role(auth.uid(), 'finance')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'hr')
    OR public.has_role(auth.uid(), 'finance')
  );

-- RLS Policies: Audit Logs
DROP POLICY IF EXISTS "trip_audit_select_authorized" ON public.trip_allowance_audit_logs;
CREATE POLICY "trip_audit_select_authorized" ON public.trip_allowance_audit_logs
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'hr')
    OR public.has_role(auth.uid(), 'finance')
    OR public.has_role(auth.uid(), 'manager')
  );

DROP POLICY IF EXISTS "trip_audit_insert_authorized" ON public.trip_allowance_audit_logs;
CREATE POLICY "trip_audit_insert_authorized" ON public.trip_allowance_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'hr')
    OR public.has_role(auth.uid(), 'finance')
  );
