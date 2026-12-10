import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdminAccess } from "@/integrations/supabase/admin-auth-middleware";
import {
  DEFAULT_TRIP_RULES,
  type TripAllowanceRecord,
  type TripAllowanceRulesState,
  type TripApprovalStatus,
  type TripLookups,
} from "@/components/trip-allowances/types";

const RulesSchema = z.object({
  autoDetectionEnabled: z.boolean(),
  excludedGovernorates: z.array(z.string()),
  eligiblePositions: z.array(z.string()),
  positionRates: z.record(z.string(), z.number().min(0)),
  locationSpecificRateEnabled: z.boolean(),
  maxDailyAllowance: z.number().min(0),
  minWorkingHours: z.number().min(0).max(24),
  weekendAllowanceEnabled: z.boolean(),
  publicHolidayAllowanceEnabled: z.boolean(),
  approvalRequirement: z.enum(["mandatory", "optional"]),
  payrollIntegrationEnabled: z.boolean(),
  effectiveDate: z.string(),
});

function fmtTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function dist(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000;
  const r = (d: number) => (d * Math.PI) / 180;
  const s = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Positions (Positions page), work locations + per-location rates (Trip Allowances tab). */
async function loadLookups(admin: any): Promise<TripLookups> {
  const [poss, locs, pols] = await Promise.all([
    admin.from("positions").select("id, name_en, name_ar, active").order("name_en"),
    admin.from("geofence_locations").select("id, name, radius_m, active").order("name"),
    admin.from("trip_allowance_policies").select("geofence_location_id, position_id, nightly_rate").not("geofence_location_id", "is", null),
  ]);
  return {
    positions: (poss.data ?? [])
      .filter((p: any) => p.active !== false)
      .map((p: any) => ({ id: p.id, nameEn: p.name_en, nameAr: p.name_ar })),
    locations: (locs.data ?? [])
      .filter((l: any) => l.active !== false)
      .map((l: any) => ({ id: l.id, name: l.name, radius: Number(l.radius_m) || 0 })),
    policies: (pols.data ?? []).map((p: any) => ({
      locationId: p.geofence_location_id,
      positionId: p.position_id,
      rate: Number(p.nightly_rate) || 0,
    })),
  };
}

/** Older saves stored position names; convert them to position ids and drop unknown/stale entries. */
function normalizeRules(rules: TripAllowanceRulesState, lookups: TripLookups): TripAllowanceRulesState {
  const byId = new Set(lookups.positions.map((p) => p.id));
  const resolve = (key: string): string | null => {
    if (byId.has(key)) return key;
    const k = key.toLowerCase().replace(/s$/, "");
    const hit = lookups.positions.find((p) => p.nameEn.toLowerCase().replace(/s$/, "") === k);
    return hit?.id ?? null;
  };
  const eligible = Array.from(new Set(rules.eligiblePositions.map(resolve).filter((x): x is string => !!x)));
  const rates: Record<string, number> = {};
  for (const [k, v] of Object.entries(rules.positionRates)) {
    const id = resolve(k);
    if (id) rates[id] = Number(v) || 0;
  }
  return { ...rules, eligiblePositions: eligible, positionRates: rates };
}

// ==========================================
// 1. Load Suite Data (Records + Rules + Lookups)
// ==========================================
export const getTripAllowanceSuiteData = createServerFn({ method: "GET" })
  .middleware([requireAdminAccess])
  .inputValidator((input) => z.object({ month: z.string().optional() }).parse(input ?? {}))
  .handler(async ({ data }): Promise<{ records: TripAllowanceRecord[]; rules: TripAllowanceRulesState; lookups: TripLookups; migrationReady: boolean }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let rules: TripAllowanceRulesState = { ...DEFAULT_TRIP_RULES };
    let migrationReady = true;
    const lookups = await loadLookups(supabaseAdmin as any).catch(() => ({ positions: [], locations: [], policies: [] }) as TripLookups);

    try {
      const { data: sRow, error: sErr } = await (supabaseAdmin as any)
        .from("trip_allowance_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (sErr) {
        migrationReady = false;
      } else if (sRow) {
        rules = {
          autoDetectionEnabled: sRow.auto_detection_enabled !== false,
          excludedGovernorates: Array.isArray(sRow.excluded_governorates) ? sRow.excluded_governorates : DEFAULT_TRIP_RULES.excludedGovernorates,
          eligiblePositions: Array.isArray(sRow.eligible_positions) ? sRow.eligible_positions : DEFAULT_TRIP_RULES.eligiblePositions,
          positionRates: (sRow.position_rates && typeof sRow.position_rates === "object") ? sRow.position_rates : DEFAULT_TRIP_RULES.positionRates,
          locationSpecificRateEnabled: sRow.location_specific_rate_enabled !== false,
          maxDailyAllowance: Number(sRow.max_daily_allowance ?? 1000),
          minWorkingHours: Number(sRow.min_working_hours ?? 8),
          weekendAllowanceEnabled: sRow.weekend_allowance_enabled !== false,
          publicHolidayAllowanceEnabled: sRow.public_holiday_allowance_enabled !== false,
          approvalRequirement: sRow.approval_requirement === "optional" ? "optional" : "mandatory",
          payrollIntegrationEnabled: sRow.payroll_integration_enabled !== false,
          effectiveDate: sRow.effective_date || DEFAULT_TRIP_RULES.effectiveDate,
        };
      }
    } catch {
      migrationReady = false;
    }
    rules = normalizeRules(rules, lookups);

    if (!migrationReady) {
      return { records: [], rules, lookups, migrationReady: false };
    }

    let query = (supabaseAdmin as any)
      .from("trip_allowance_records")
      .select(
        "*, profiles:employee_id(id, full_name, emp_code, departments:department_id(name_en), positions:position_id(name_en)), trip_allowance_audit_logs(id, title, subtitle, tone, created_at)",
      )
      .order("attendance_date", { ascending: false })
      .limit(500);

    if (data.month && /^\d{4}-\d{2}$/.test(data.month)) {
      const [y, m] = data.month.split("-").map(Number);
      const start = `${data.month}-01`;
      const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
      query = query.gte("attendance_date", start).lte("attendance_date", end);
    }

    const { data: rows, error } = await query;
    if (error) {
      console.error("[trip-allowance] records query failed:", error.message);
      return { records: [], rules, lookups, migrationReady: false };
    }

    const records: TripAllowanceRecord[] = (rows ?? []).map((r: any) => {
      const prof = r.profiles ?? {};
      const audits = Array.isArray(r.trip_allowance_audit_logs)
        ? [...r.trip_allowance_audit_logs]
            .sort((a: any, b: any) => String(a.created_at).localeCompare(String(b.created_at)))
            .map((a: any) => ({
              title: a.title,
              subtitle: a.subtitle || "",
              time: fmtDateTime(a.created_at),
              tone: (a.tone || "blue") as "blue" | "green" | "amber" | "red",
            }))
        : [];

      return {
        id: r.id,
        tripCode: r.trip_code,
        employeeId: r.employee_id,
        employeeName: prof.full_name || "Employee",
        employeeCode: prof.emp_code || r.employee_id.slice(0, 8).toUpperCase(),
        position: prof.positions?.name_en || "Staff",
        department: prof.departments?.name_en || "General",
        governorate: r.governorate || "Unknown",
        projectSite: r.project_site || r.governorate || "Field Site",
        startDate: r.start_date,
        endDate: r.end_date,
        attendanceDate: r.attendance_date,
        checkInTime: fmtTime(r.check_in_time),
        checkOutTime: fmtTime(r.check_out_time),
        checkInCoords: [Number(r.check_in_lat ?? 30.0444), Number(r.check_in_lng ?? 31.2357)],
        checkOutCoords: [Number(r.check_out_lat ?? r.check_in_lat ?? 30.0444), Number(r.check_out_lng ?? r.check_in_lng ?? 31.2357)],
        gpsAccuracyMeters: Math.round(Number(r.gps_accuracy_m ?? 10)),
        gpsVerified: r.gps_verified !== false,
        tripDays: Number(r.trip_days ?? 1),
        dailyRateEgp: Number(r.daily_rate_egp ?? 0),
        totalEgp: Number(r.total_egp ?? 0),
        status: (r.status || "pending") as TripApprovalStatus,
        rejectionReason: r.rejection_reason ?? undefined,
        createdOn: fmtDateTime(r.created_at),
        auditHistory: audits,
      };
    });

    return { records, rules, lookups, migrationReady: true };
  });

// ==========================================
// 2. Sync Trip Records from GPS Attendance
// ==========================================
export const syncTripAllowanceFromAttendance = createServerFn({ method: "POST" })
  .middleware([requireAdminAccess])
  .inputValidator((input) => z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const lookups = await loadLookups(supabaseAdmin as any);
    const { data: sRow } = await (supabaseAdmin as any)
      .from("trip_allowance_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (sRow && sRow.auto_detection_enabled === false) {
      return { ok: true, created: 0, skippedReason: "Automatic trip detection is turned off in Allowance Rules." };
    }

    const rules = normalizeRules(
      {
        ...DEFAULT_TRIP_RULES,
        eligiblePositions: Array.isArray(sRow?.eligible_positions) ? sRow.eligible_positions : [],
        positionRates: sRow?.position_rates && typeof sRow.position_rates === "object" ? sRow.position_rates : {},
      },
      lookups,
    );
    const excluded = new Set(
      ((sRow?.excluded_governorates ?? DEFAULT_TRIP_RULES.excludedGovernorates) as string[]).map((g) => g.trim().toLowerCase()),
    );
    const eligible = new Set(rules.eligiblePositions);
    const rates = rules.positionRates;
    const maxCap = Number(sRow?.max_daily_allowance ?? 1000);
    const minHours = Number(sRow?.min_working_hours ?? 0);
    const allowWeekend = sRow?.weekend_allowance_enabled !== false;
    const useLocationRates = sRow?.location_specific_rate_enabled !== false;

    const policyRate = new Map<string, number>();
    for (const p of lookups.policies) policyRate.set(`${p.locationId}:${p.positionId}`, p.rate);

    const { data: fenceRows } = await supabaseAdmin
      .from("geofence_locations")
      .select("id, name, lat, lng, radius_m, active");
    const fences = (fenceRows ?? []).filter((f: any) => f.active !== false && f.lat != null && f.lng != null);

    const [y, m] = data.month.split("-").map(Number);
    const start = `${data.month}-01`;
    const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

    const { data: attRows, error: attErr } = await supabaseAdmin
      .from("attendance")
      .select("id, employee_id, date, in_time, out_time, lat, lng, out_lat, out_lng, accuracy_m, branch, city, district, profiles:employee_id(id, full_name, position_id)")
      .gte("date", start)
      .lte("date", end)
      .not("lat", "is", null)
      .limit(2000);

    if (attErr) throw new Error(attErr.message);

    let created = 0;
    for (const a of (attRows ?? []) as any[]) {
      const city = String(a.city || a.district || "").trim();
      if (!city) continue;
      if (excluded.has(city.toLowerCase())) continue;

      const positionId: string | null = a.profiles?.position_id ?? null;
      if (!positionId) continue;
      if (eligible.size > 0 && !eligible.has(positionId)) continue;

      // Weekend check (Fri=5, Sat=6)
      const dow = new Date(`${a.date}T12:00:00Z`).getUTCDay();
      if (!allowWeekend && (dow === 5 || dow === 6)) continue;

      // Minimum working hours check if checked out
      if (minHours > 0 && a.in_time && a.out_time) {
        const hrs = (new Date(a.out_time).getTime() - new Date(a.in_time).getTime()) / 3600000;
        if (hrs < minHours) continue;
      }

      // Rate: location-specific rate (Trip Allowances tab) first, else the position's default daily rate.
      let dailyRate = 0;
      let siteName: string = a.branch || city;
      if (useLocationRates) {
        let best: any = null;
        let bd = Infinity;
        for (const f of fences) {
          const d = dist(a.lat, a.lng, f.lat, f.lng);
          if (d <= (f.radius_m ?? 0) && d < bd) {
            bd = d;
            best = f;
          }
        }
        if (best) {
          siteName = best.name;
          dailyRate = policyRate.get(`${best.id}:${positionId}`) ?? 0;
        }
      }
      if (dailyRate <= 0) dailyRate = Number(rates[positionId]) || 0;
      if (dailyRate <= 0) continue; // no configured rate for this position — nothing to pay
      if (maxCap > 0 && dailyRate > maxCap) dailyRate = maxCap;

      const tripCode = `TRP-${a.date.replace(/-/g, "")}-${String(a.employee_id).slice(0, 5).toUpperCase()}`;

      const { data: inserted, error: insErr } = await (supabaseAdmin as any)
        .from("trip_allowance_records")
        .upsert(
          {
            trip_code: tripCode,
            employee_id: a.employee_id,
            attendance_id: a.id,
            governorate: city,
            project_site: siteName,
            start_date: a.date,
            end_date: a.date,
            attendance_date: a.date,
            check_in_time: a.in_time,
            check_out_time: a.out_time,
            check_in_lat: a.lat,
            check_in_lng: a.lng,
            check_out_lat: a.out_lat ?? a.lat,
            check_out_lng: a.out_lng ?? a.lng,
            gps_accuracy_m: a.accuracy_m ?? 10,
            gps_verified: true,
            trip_days: 1,
            daily_rate_egp: dailyRate,
            total_egp: dailyRate,
            status: "pending",
          },
          { onConflict: "employee_id,attendance_date", ignoreDuplicates: true },
        )
        .select("id")
        .maybeSingle();

      if (!insErr && inserted?.id) {
        created++;
        await (supabaseAdmin as any).from("trip_allowance_audit_logs").insert({
          record_id: inserted.id,
          actor_id: context.userId,
          action: "created",
          title: "Trip record created (Pending)",
          subtitle: `Auto-generated from GPS attendance in ${city}`,
          tone: "amber",
        });
      }
    }

    return { ok: true, created, skippedReason: undefined as string | undefined };
  });

// ==========================================
// 2b. Save per-location rates (same table as admin/allowances → Trip Allowances tab)
// ==========================================
export const saveTripLocationRates = createServerFn({ method: "POST" })
  .middleware([requireAdminAccess])
  .inputValidator((input) =>
    z
      .object({
        entries: z
          .array(
            z.object({
              locationId: z.string().uuid(),
              positionId: z.string().uuid(),
              rate: z.number().min(0).max(100000).nullable(),
            }),
          )
          .min(1)
          .max(500),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;

    const [{ data: existing }, { data: poss }] = await Promise.all([
      admin.from("trip_allowance_policies").select("id, geofence_location_id, position_id").not("geofence_location_id", "is", null),
      admin.from("positions").select("id, name_en"),
    ]);
    const existingId = new Map<string, string>();
    for (const e of existing ?? []) existingId.set(`${e.geofence_location_id}:${e.position_id}`, e.id);
    const posName = new Map<string, string>((poss ?? []).map((p: any) => [p.id, p.name_en]));

    const toDelete: string[] = [];
    const toUpsert: any[] = [];
    for (const e of data.entries) {
      const id = existingId.get(`${e.locationId}:${e.positionId}`);
      if (e.rate === null) {
        if (id) toDelete.push(id);
        continue;
      }
      toUpsert.push({
        ...(id ? { id } : {}),
        geofence_location_id: e.locationId,
        position_id: e.positionId,
        job_grade: posName.get(e.positionId) ?? "position",
        nightly_rate: e.rate,
      });
    }

    if (toDelete.length) {
      const { error } = await admin.from("trip_allowance_policies").delete().in("id", toDelete);
      if (error) throw new Error(error.message);
    }
    if (toUpsert.length) {
      const { error } = await admin.from("trip_allowance_policies").upsert(toUpsert);
      if (error) throw new Error(error.message);
    }

    await supabaseAdmin.from("security_audit_events").insert({
      kind: "trip_location_rates_updated",
      severity: "info",
      path: "/admin/trip-allowances",
      detail: { actor_id: context.userId, upserted: toUpsert.length, removed: toDelete.length },
    } as never);

    return { ok: true, upserted: toUpsert.length, removed: toDelete.length };
  });

// ==========================================
// 3. Approve / Reject / Mark Paid
// ==========================================
export const updateTripAllowanceStatus = createServerFn({ method: "POST" })
  .middleware([requireAdminAccess])
  .inputValidator((input) =>
    z
      .object({
        ids: z.array(z.string().uuid()).min(1),
        status: z.enum(["pending", "approved", "rejected", "adjusted", "paid"]),
        reason: z.string().max(250).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.status === "rejected" && !data.reason?.trim()) {
      throw new Error("Rejection reason is required when rejecting a trip allowance.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();

    const { error } = await (supabaseAdmin as any)
      .from("trip_allowance_records")
      .update({
        status: data.status,
        rejection_reason: data.status === "rejected" ? data.reason?.trim() : null,
        decided_by: context.userId,
        decided_at: now,
        updated_at: now,
      })
      .in("id", data.ids);

    if (error) throw new Error(error.message);

    const auditRows = data.ids.map((id) => ({
      record_id: id,
      actor_id: context.userId,
      action: data.status,
      title: `Status updated to ${data.status}`,
      subtitle: data.reason?.trim() ? `Reason: ${data.reason.trim()}` : "Updated by HR/Admin",
      tone: data.status === "approved" || data.status === "paid" ? "green" : data.status === "rejected" ? "red" : "blue",
    }));

    await Promise.all([
      (supabaseAdmin as any).from("trip_allowance_audit_logs").insert(auditRows),
      supabaseAdmin.from("security_audit_events").insert({
        kind: "trip_allowance_decision",
        severity: "info",
        path: "/admin/trip-allowances",
        detail: { actor_id: context.userId, ids: data.ids, status: data.status, reason: data.reason ?? null },
      } as never),
    ]);

    return { ok: true, count: data.ids.length };
  });

// ==========================================
// 4. Adjust Trip Days & Daily Rate
// ==========================================
export const adjustTripAllowanceRecord = createServerFn({ method: "POST" })
  .middleware([requireAdminAccess])
  .inputValidator((input) =>
    z
      .object({
        id: z.string().uuid(),
        days: z.number().int().min(1).max(31),
        rate: z.number().min(0).max(100000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const total = data.days * data.rate;
    const now = new Date().toISOString();

    const { error } = await (supabaseAdmin as any)
      .from("trip_allowance_records")
      .update({
        trip_days: data.days,
        daily_rate_egp: data.rate,
        total_egp: total,
        status: "adjusted",
        decided_by: context.userId,
        decided_at: now,
        updated_at: now,
      })
      .eq("id", data.id);

    if (error) throw new Error(error.message);

    await (supabaseAdmin as any).from("trip_allowance_audit_logs").insert({
      record_id: data.id,
      actor_id: context.userId,
      action: "adjusted",
      title: "Allowance adjusted",
      subtitle: `${data.days} days × ${data.rate} EGP = ${total.toLocaleString()} EGP`,
      tone: "blue",
    });

    return { ok: true, total };
  });

// ==========================================
// 5. Save Global Allowance Rules & Settings
// ==========================================
export const saveTripAllowanceRules = createServerFn({ method: "POST" })
  .middleware([requireAdminAccess])
  .inputValidator((input) => RulesSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await (supabaseAdmin as any)
      .from("trip_allowance_settings")
      .upsert({
        id: 1,
        auto_detection_enabled: data.autoDetectionEnabled,
        excluded_governorates: data.excludedGovernorates,
        eligible_positions: data.eligiblePositions,
        position_rates: data.positionRates,
        location_specific_rate_enabled: data.locationSpecificRateEnabled,
        max_daily_allowance: data.maxDailyAllowance,
        min_working_hours: data.minWorkingHours,
        weekend_allowance_enabled: data.weekendAllowanceEnabled,
        public_holiday_allowance_enabled: data.publicHolidayAllowanceEnabled,
        approval_requirement: data.approvalRequirement,
        payroll_integration_enabled: data.payrollIntegrationEnabled,
        effective_date: data.effectiveDate,
        updated_by: context.userId,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error("[trip-allowance] saveTripAllowanceRules failed:", error.message);
      throw new Error("Unable to save trip allowance rules right now. Please try again later.");
    }

    await supabaseAdmin.from("security_audit_events").insert({
      kind: "trip_allowance_rules_updated",
      severity: "info",
      path: "/admin/trip-allowances",
      detail: { actor_id: context.userId, ...data },
    } as never);

    return { ok: true };
  });

// ==========================================
// 6. Bulk Import Trip Allowances from Excel
// ==========================================
const ExcelImportRowSchema = z.object({
  employeeCode: z.string().optional(),
  employeeName: z.string().optional(),
  governorate: z.string().optional(),
  projectSite: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  attendanceDate: z.string().optional(),
  tripDays: z.number().min(1).optional(),
  dailyRateEgp: z.number().min(0).optional(),
  totalEgp: z.number().min(0).optional(),
  status: z.enum(["pending", "approved", "rejected", "adjusted", "paid"]).optional(),
});

export const importTripAllowancesFromExcel = createServerFn({ method: "POST" })
  .middleware([requireAdminAccess])
  .inputValidator((input) =>
    z
      .object({
        month: z.string().regex(/^\d{4}-\d{2}$/),
        rows: z.array(ExcelImportRowSchema).min(1),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [profRes, settingsRes] = await Promise.all([
      supabaseAdmin.from("profiles").select("id, full_name, employee_code, position_id"),
      (supabaseAdmin as any).from("trip_allowance_settings").select("position_rates").eq("id", 1).maybeSingle(),
    ]);

    const profiles = profRes.data ?? [];
    const byCode = new Map<string, any>();
    const byName = new Map<string, any>();
    for (const p of profiles) {
      if (p.employee_code) byCode.set(String(p.employee_code).trim().toLowerCase(), p);
      if (p.full_name) byName.set(String(p.full_name).trim().toLowerCase(), p);
    }

    const posRates: Record<string, number> = settingsRes.data?.position_rates ?? {};
    const dedupMap = new Map<string, any>();
    const skipped: { row: number; reason: string }[] = [];

    data.rows.forEach((r, idx) => {
      const codeKey = (r.employeeCode ?? "").trim().toLowerCase();
      const nameKey = (r.employeeName ?? "").trim().toLowerCase();
      const emp = (codeKey && byCode.get(codeKey)) || (nameKey && byName.get(nameKey));

      if (!emp) {
        skipped.push({
          row: idx + 2,
          reason: `Employee not found (${r.employeeCode || r.employeeName || "empty"})`,
        });
        return;
      }

      const attendanceDate = r.attendanceDate || r.startDate || `${data.month}-01`;
      const startDate = r.startDate || attendanceDate;
      const endDate = r.endDate || startDate;
      const tripDays = Math.max(1, Math.round(r.tripDays ?? 1));
      const fallbackRate = emp.position_id ? Number(posRates[emp.position_id] ?? 0) : 0;
      const rawTotal = r.totalEgp != null && r.totalEgp > 0 ? r.totalEgp : 0;
      const dailyRate =
        r.dailyRateEgp != null && r.dailyRateEgp > 0
          ? r.dailyRateEgp
          : rawTotal > 0
            ? Math.round((rawTotal / tripDays) * 100) / 100
            : fallbackRate;
      const total = rawTotal > 0 ? rawTotal : tripDays * dailyRate;
      const randSuffix = Math.floor(1000 + Math.random() * 8999);

      dedupMap.set(`${emp.id}:${attendanceDate}`, {
        trip_code: `TRP-${attendanceDate.replace(/-/g, "")}-${idx + 1}-${randSuffix}`,
        employee_id: emp.id,
        governorate: (r.governorate ?? "External").trim() || "External",
        project_site: r.projectSite?.trim() || null,
        start_date: startDate,
        end_date: endDate,
        attendance_date: attendanceDate,
        gps_verified: false,
        trip_days: tripDays,
        daily_rate_egp: dailyRate,
        total_egp: total,
        status: r.status ?? "pending",
        decided_by: r.status && r.status !== "pending" ? context.userId : null,
        decided_at: r.status && r.status !== "pending" ? new Date().toISOString() : null,
      });
    });

    const toInsert = Array.from(dedupMap.values());

    if (toInsert.length > 0) {
      const { data: upserted, error } = await (supabaseAdmin as any)
        .from("trip_allowance_records")
        .upsert(toInsert, { onConflict: "employee_id,attendance_date" })
        .select("id, governorate, total_egp");
      if (error) throw new Error(error.message);

      if (Array.isArray(upserted) && upserted.length > 0) {
        await (supabaseAdmin as any).from("trip_allowance_audit_logs").insert(
          upserted.map((rec: any) => ({
            record_id: rec.id,
            actor_id: context.userId,
            action: "excel_import",
            title: "Imported from Excel",
            subtitle: `${rec.governorate} · ${Number(rec.total_egp ?? 0).toLocaleString()} EGP`,
            tone: "blue",
          })),
        );
      }
    }

    await supabaseAdmin.from("security_audit_events").insert({
      kind: "trip_allowances_excel_imported",
      severity: "info",
      path: "/admin/trip-allowances",
      detail: {
        actor_id: context.userId,
        imported: toInsert.length,
        skipped: skipped.length,
      },
    } as never);

    return { imported: toInsert.length, skipped };
  });
