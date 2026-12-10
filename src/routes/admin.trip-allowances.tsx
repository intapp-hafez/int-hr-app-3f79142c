import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, MapPin, Users, CheckSquare, Sliders, FileSearch, RefreshCw, Layers, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_TRIP_RULES,
  EMPTY_TRIP_LOOKUPS,
  type TripAllowanceRulesState,
  type TripApprovalStatus,
} from "@/components/trip-allowances/types";
import {
  getTripAllowanceSuiteData,
  syncTripAllowanceFromAttendance,
  updateTripAllowanceStatus,
  adjustTripAllowanceRecord,
  saveTripAllowanceRules,
  saveTripLocationRates,
  importTripAllowancesFromExcel,
} from "@/backend/functions/trip-allowance-suite.functions";
import {
  TripExcelImportModal,
  type ParsedTripExcelRow,
} from "@/components/trip-allowances/TripExcelImportModal";
import { TripOverviewTab } from "@/components/trip-allowances/TripOverviewTab";
import { DailyTripAttendanceTab } from "@/components/trip-allowances/DailyTripAttendanceTab";
import { EmployeeTripSummaryTab } from "@/components/trip-allowances/EmployeeTripSummaryTab";
import { TripApprovalManagementTab } from "@/components/trip-allowances/TripApprovalManagementTab";
import { TripDetailsVerificationView } from "@/components/trip-allowances/TripDetailsVerificationView";
import { AllowanceRulesSettingsTab } from "@/components/trip-allowances/AllowanceRulesSettingsTab";
import { TripAllowancesTab } from "@/components/admin/TripAllowancesTab";

export const Route = createFileRoute("/admin/trip-allowances")({
  component: AdminTripAllowancesPage,
});

type TabId = "overview" | "daily" | "summary" | "approvals" | "details" | "policies" | "rules";

function AdminTripAllowancesPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [detailId, setDetailId] = useState<string>("");
  const [importOpen, setImportOpen] = useState(false);

  const suiteQ = useQuery({
    queryKey: ["trip-allowance-suite", month],
    queryFn: () => getTripAllowanceSuiteData({ data: { month } }),
  });

  const records = suiteQ.data?.records ?? [];
  const rules = suiteQ.data?.rules ?? DEFAULT_TRIP_RULES;
  const lookups = suiteQ.data?.lookups ?? EMPTY_TRIP_LOOKUPS;

  const syncMut = useMutation({
    mutationFn: () => syncTripAllowanceFromAttendance({ data: { month } }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["trip-allowance-suite"] });
      if (res.skippedReason) {
        toast.info(res.skippedReason);
      } else {
        toast.success(`Synced GPS attendance: ${res.created} new trip record(s) created`);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusMut = useMutation({
    mutationFn: (vars: { ids: string[]; status: TripApprovalStatus; reason?: string }) =>
      updateTripAllowanceStatus({ data: vars }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["trip-allowance-suite"] });
      toast.success(`Updated ${vars.ids.length} record(s) to ${vars.status}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const adjustMut = useMutation({
    mutationFn: (vars: { id: string; days: number; rate: number }) =>
      adjustTripAllowanceRecord({ data: vars }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trip-allowance-suite"] });
      toast.success("Trip allowance adjusted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rulesMut = useMutation({
    mutationFn: (next: TripAllowanceRulesState) => saveTripAllowanceRules({ data: next }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trip-allowance-suite"] });
      toast.success("Allowance rules saved to database");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const locRatesMut = useMutation({
    mutationFn: (entries: { locationId: string; positionId: string; rate: number | null }[]) =>
      saveTripLocationRates({ data: { entries } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trip-allowance-suite"] });
      qc.invalidateQueries({ queryKey: ["trip-allowance-matrix"] });
      toast.success("Location allowance rates saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const excelImportMut = useMutation({
    mutationFn: (rows: ParsedTripExcelRow[]) =>
      importTripAllowancesFromExcel({ data: { month, rows } }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["trip-allowance-suite"] });
      setImportOpen(false);
      if (res.skipped.length > 0) {
        toast.warning(
          `Imported ${res.imported} record(s); skipped ${res.skipped.length} unmatched row(s).`,
        );
      } else {
        toast.success(`Imported ${res.imported} trip allowance record(s) from Excel`);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateStatus = (ids: string[], status: TripApprovalStatus, reason?: string) => {
    if (!ids.length) return;
    if (status === "rejected" && !reason?.trim()) {
      toast.error("Rejection reason is required when rejecting");
      return;
    }
    statusMut.mutate({ ids, status, reason });
  };

  const adjustRecord = (id: string, days: number, rate: number) => {
    adjustMut.mutate({ id, days, rate });
  };

  const toggleExcludedGovernorate = (governorate: string) => {
    const clean = governorate.trim();
    if (!clean) return;
    const exists = rules.excludedGovernorates.some(
      (g) => g.trim().toLowerCase() === clean.toLowerCase(),
    );
    const nextList = exists
      ? rules.excludedGovernorates.filter((g) => g.trim().toLowerCase() !== clean.toLowerCase())
      : [...rules.excludedGovernorates, clean];
    rulesMut.mutate({ ...rules, excludedGovernorates: nextList });
  };

  const openDetails = (id: string) => {
    setDetailId(id);
    setActiveTab("details");
  };

  const detailIdx = Math.max(0, records.findIndex((r) => r.id === detailId));
  const detailRecord = records[detailIdx] ?? records[0];

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview Dashboard", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "daily", label: "Daily Trip Attendance", icon: <MapPin className="w-4 h-4" /> },
    { id: "summary", label: "Employee Trip Summary", icon: <Users className="w-4 h-4" /> },
    { id: "approvals", label: "Allowance Approvals", icon: <CheckSquare className="w-4 h-4" /> },
    { id: "details", label: "Trip Details & Verification", icon: <FileSearch className="w-4 h-4" /> },
    { id: "policies", label: "Location Policies", icon: <Layers className="w-4 h-4" /> },
    { id: "rules", label: "Allowance Rules & Settings", icon: <Sliders className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Module Header & Sub-Navigation */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand">
              Trip Allowance Management
            </span>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Trip Allowance Suite
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-soft focus:outline-hidden focus:ring-1 focus:ring-brand"
            />
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-soft hover:border-brand hover:text-brand"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Excel
            </button>
            <button
              onClick={() => syncMut.mutate()}
              disabled={syncMut.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 py-2 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncMut.isPending ? "animate-spin" : ""}`} />
              {syncMut.isPending ? "Syncing..." : "Sync GPS Attendance"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-soft">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-gradient-brand text-brand-foreground shadow-brand"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screen Content */}
      {suiteQ.isLoading ? (
        <div className="rounded-3xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Loading live trip allowance data...
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <TripOverviewTab records={records} onNavigateTab={(t) => setActiveTab(t)} />
          )}
          {activeTab === "daily" && (
            <DailyTripAttendanceTab
              records={records}
              onViewDetails={openDetails}
              onUpdateStatus={updateStatus}
            />
          )}
          {activeTab === "summary" && (
            <EmployeeTripSummaryTab
              records={records}
              onViewDetails={openDetails}
              onUpdateStatus={updateStatus}
            />
          )}
          {activeTab === "approvals" && (
            <TripApprovalManagementTab
              records={records}
              onViewDetails={openDetails}
              onUpdateStatus={updateStatus}
              onAdjustRecord={adjustRecord}
            />
          )}
          {activeTab === "details" &&
            (detailRecord ? (
              <TripDetailsVerificationView
                record={detailRecord}
                hasPrev={detailIdx > 0}
                hasNext={detailIdx < records.length - 1}
                onPrev={() => setDetailId(records[detailIdx - 1].id)}
                onNext={() => setDetailId(records[detailIdx + 1].id)}
                onBack={() => setActiveTab("approvals")}
                onUpdateStatus={updateStatus}
              />
            ) : (
              <div className="rounded-3xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
                No trip records for {month} yet. Click <strong>Sync GPS Attendance</strong> to detect trips from attendance.
              </div>
            ))}
          {activeTab === "policies" && (
            <TripAllowancesTab
              excludedGovernorates={rules.excludedGovernorates}
              onToggleExcludedGovernorate={toggleExcludedGovernorate}
              togglingExcluded={rulesMut.isPending}
            />
          )}
          {activeTab === "rules" && (
            <AllowanceRulesSettingsTab
              key={`${JSON.stringify(rules)}-${lookups.policies.length}`}
              rules={rules}
              lookups={lookups}
              saving={rulesMut.isPending || locRatesMut.isPending}
              onSaveRules={(next) => rulesMut.mutate(next)}
              onSaveLocationRates={(entries) => locRatesMut.mutateAsync(entries).then(() => undefined)}
            />
          )}
        </>
      )}

      <TripExcelImportModal
        open={importOpen}
        month={month}
        importing={excelImportMut.isPending}
        onClose={() => setImportOpen(false)}
        onConfirmImport={(rows) => excelImportMut.mutate(rows)}
      />
    </div>
  );
}
