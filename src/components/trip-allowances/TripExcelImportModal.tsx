import { useRef, useState } from "react";
import { Upload, Download, FileSpreadsheet, X, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { downloadTemplate, parseExcelFile } from "@/lib/excel";

export interface ParsedTripExcelRow {
  employeeCode?: string;
  employeeName?: string;
  governorate?: string;
  projectSite?: string;
  startDate?: string;
  endDate?: string;
  attendanceDate?: string;
  tripDays?: number;
  dailyRateEgp?: number;
  totalEgp?: number;
  status?: "pending" | "approved" | "rejected" | "adjusted" | "paid";
}

function normalizeKey(k: string): string {
  return k.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function parseExcelDate(raw: unknown): string | undefined {
  if (raw == null || raw === "") return undefined;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const ms = Math.round((raw - 25569) * 86400 * 1000);
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return undefined;
}

function pickField(norm: Record<string, unknown>, aliases: string[]): unknown {
  for (const a of aliases) {
    if (norm[a] !== undefined && norm[a] !== "") return norm[a];
  }
  return undefined;
}

function mapRawRow(raw: Record<string, unknown>): ParsedTripExcelRow {
  const norm: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    norm[normalizeKey(k)] = v;
  }

  const rawEmployee = String(
    pickField(norm, ["employee", "staff"]) ?? "",
  ).trim();

  const employeeCode =
    String(
      pickField(norm, ["employee_code", "emp_code", "code", "emp_id", "employee_id", "staff_code"]) ??
        rawEmployee,
    ).trim() || undefined;

  const employeeName =
    String(
      pickField(norm, ["employee_name", "full_name", "name", "emp_name", "staff_name"]) ??
        rawEmployee,
    ).trim() || undefined;

  const governorate = String(
    pickField(norm, ["governorate", "city", "gov", "destination", "region"]) ?? "",
  ).trim() || undefined;

  const projectSite = String(
    pickField(norm, ["project_site", "project", "site", "work_location", "location", "location_name"]) ?? "",
  ).trim() || undefined;

  const attendanceDate = parseExcelDate(
    pickField(norm, ["attendance_date", "date", "trip_date", "day"]),
  );
  const startDate = parseExcelDate(pickField(norm, ["start_date", "from_date", "from"])) ?? attendanceDate;
  const endDate = parseExcelDate(pickField(norm, ["end_date", "to_date", "to"])) ?? startDate;

  const rawDays = Number(pickField(norm, ["trip_days", "days", "nights", "count"]) ?? 0);
  const tripDays = Number.isFinite(rawDays) && rawDays >= 1 ? Math.round(rawDays) : undefined;

  const rawRate = Number(
    pickField(norm, ["daily_rate_egp", "daily_rate", "rate", "rate_egp", "allowance_rate"]) ?? 0,
  );
  const dailyRateEgp = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : undefined;

  const rawTotal = Number(
    pickField(norm, [
      "trip_allowance",
      "trip_allowance_egp",
      "allowance",
      "allowance_egp",
      "total_egp",
      "total",
      "amount",
      "earned_amount",
    ]) ?? 0,
  );
  const totalEgp = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : undefined;
  const resolvedDailyRate =
    dailyRateEgp ?? (totalEgp ? Math.round((totalEgp / (tripDays ?? 1)) * 100) / 100 : undefined);

  const rawStatus = String(pickField(norm, ["status"]) ?? "").trim().toLowerCase();
  const status = (["pending", "approved", "rejected", "adjusted", "paid"] as const).includes(
    rawStatus as any,
  )
    ? (rawStatus as ParsedTripExcelRow["status"])
    : undefined;

  return {
    employeeCode,
    employeeName,
    governorate,
    projectSite,
    startDate,
    endDate,
    attendanceDate: attendanceDate ?? startDate,
    tripDays,
    dailyRateEgp: resolvedDailyRate,
    totalEgp,
    status,
  };
}

export function TripExcelImportModal({
  open,
  month,
  importing,
  onClose,
  onConfirmImport,
}: {
  open: boolean;
  month: string;
  importing: boolean;
  onClose: () => void;
  onConfirmImport: (rows: ParsedTripExcelRow[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedTripExcelRow[]>([]);

  if (!open) return null;

  const handleDownloadTemplate = () => {
    downloadTemplate(
      "trip-allowances-template.xlsx",
      [
        "employee_code",
        "employee_name",
        "governorate",
        "project_site",
        "attendance_date",
        "trip_days",
        "daily_rate_egp",
        "total_egp",
        "status",
      ],
      [
        {
          employee_code: "EMP-001",
          employee_name: "Ahmed Hassan",
          governorate: "Alexandria",
          project_site: "Port Site A",
          attendance_date: `${month}-05`,
          trip_days: 2,
          daily_rate_egp: 300,
          total_egp: 600,
          status: "pending",
        },
      ],
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await parseExcelFile<Record<string, unknown>>(file);
      const mapped = raw
        .map(mapRawRow)
        .filter((r) => r.employeeCode || r.employeeName);
      setFileName(file.name);
      setRows(mapped);
      if (mapped.length === 0) {
        toast.error("No valid employee rows found in the Excel file.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to read Excel file");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Import Trip Allowances from Excel
              </h2>
              <p className="text-xs text-muted-foreground">
                Upload any readymade Excel/CSV sheet with employee code or name, governorate, date, days, and rate.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-4">
          <div className="text-xs">
            <p className="font-semibold text-foreground">
              {fileName ? `Selected: ${fileName} (${rows.length} rows)` : "Choose an .xlsx, .xls, or .csv file"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Auto-detects columns like <code>employee_code</code>, <code>employee_name</code>,{" "}
              <code>governorate</code>, <code>project_site</code>, <code>date</code>, <code>days</code>,{" "}
              <code>rate</code>, <code>total</code>. Missing rates auto-fill from position defaults.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5" />
              Download Template
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
            >
              <Upload className="h-3.5 w-3.5" />
              Choose Excel File
            </button>
          </div>
        </div>

        {rows.length > 0 && (
          <div className="mt-4 overflow-hidden rounded-xl border border-border">
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 border-b border-border bg-muted/80 text-left text-[11px] uppercase tracking-wider text-muted-foreground backdrop-blur">
                  <tr>
                    <th className="px-3 py-2 font-semibold">#</th>
                    <th className="px-3 py-2 font-semibold">Employee</th>
                    <th className="px-3 py-2 font-semibold">Governorate</th>
                    <th className="px-3 py-2 font-semibold">Project / Site</th>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 text-center font-semibold">Days</th>
                    <th className="px-3 py-2 text-right font-semibold">Rate (EGP)</th>
                    <th className="px-3 py-2 text-right font-semibold">Total (EGP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {rows.slice(0, 50).map((r, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                      <td className="px-3 py-2 font-medium text-foreground">
                        {r.employeeName || r.employeeCode}
                        {r.employeeName && r.employeeCode && (
                          <span className="ml-1.5 text-[10px] text-muted-foreground">
                            ({r.employeeCode})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-foreground">{r.governorate || "External"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{r.projectSite || "—"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{r.attendanceDate || `${month}-01`}</td>
                      <td className="px-3 py-2 text-center font-semibold text-foreground">{r.tripDays ?? 1}</td>
                      <td className="px-3 py-2 text-right text-foreground">
                        {r.dailyRateEgp ? r.dailyRateEgp.toLocaleString() : "Auto"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-brand">
                        {r.totalEgp
                          ? r.totalEgp.toLocaleString()
                          : r.dailyRateEgp
                            ? ((r.tripDays ?? 1) * r.dailyRateEgp).toLocaleString()
                            : "Auto"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 50 && (
              <p className="border-t border-border bg-muted/30 px-3 py-1.5 text-[11px] text-muted-foreground">
                Showing first 50 of {rows.length} rows.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            {rows.length > 0 ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Ready to import {rows.length} record(s) into {month}
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
                Upload an Excel file to preview records before importing
              </>
            )}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-border bg-background px-4 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={rows.length === 0 || importing}
              onClick={() => onConfirmImport(rows)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-4 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95 disabled:opacity-50"
            >
              {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Import {rows.length} Record{rows.length === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
