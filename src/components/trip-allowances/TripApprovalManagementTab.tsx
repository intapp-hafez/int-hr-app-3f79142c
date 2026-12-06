import { useState, useMemo } from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Pencil,
  Wallet,
  Search,
  Eye,
  Check,
  X,
  History,
  MapPin,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import type { TripAllowanceRecord, TripApprovalStatus } from "./types";
import { StatusPill } from "./DailyTripAttendanceTab";

type Props = {
  records: TripAllowanceRecord[];
  onViewDetails: (recordId: string) => void;
  onUpdateStatus: (ids: string[], status: TripApprovalStatus, reason?: string) => void;
  onAdjustRecord: (id: string, days: number, rate: number) => void;
};

export function TripApprovalManagementTab({ records, onViewDetails, onUpdateStatus, onAdjustRecord }: Props) {
  const [statusTab, setStatusTab] = useState<TripApprovalStatus | "all">("pending");
  const [govFilter, setGovFilter] = useState("all");
  const [posFilter, setPosFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string>(records[0]?.id ?? "");
  const [rejectReason, setRejectReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);
  const [adjDays, setAdjDays] = useState(1);
  const [adjRate, setAdjRate] = useState(450);

  const counts = useMemo(
    () => ({
      pending: records.filter((r) => r.status === "pending").length,
      approved: records.filter((r) => r.status === "approved").length,
      rejected: records.filter((r) => r.status === "rejected").length,
      adjusted: records.filter((r) => r.status === "adjusted").length,
      paid: records.filter((r) => r.status === "paid").length,
    }),
    [records],
  );

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (statusTab !== "all" && r.status !== statusTab) return false;
      if (govFilter !== "all" && r.governorate !== govFilter) return false;
      if (posFilter !== "all" && r.position !== posFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.employeeName.toLowerCase().includes(q) ||
          r.employeeCode.toLowerCase().includes(q) ||
          r.projectSite.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [records, statusTab, govFilter, posFilter, search]);

  const activeRecord = useMemo(
    () => records.find((r) => r.id === activeId) ?? filtered[0] ?? records[0] ?? null,
    [records, filtered, activeId],
  );

  const handleReject = (ids: string[]) => {
    if (!rejectReason.trim()) {
      toast.error("Rejection reason is required when rejecting");
      return;
    }
    onUpdateStatus(ids, "rejected", rejectReason.trim());
    setRejectReason("");
    toast.success("Trip record(s) rejected");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Trip Approval Management</h2>
          <p className="text-xs text-muted-foreground">
            Review and approve employee trip allowance records based on attendance and location verification.
          </p>
        </div>
        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold">
          <Download className="w-3.5 h-3.5" /> Export
        </button>
      </div>

      {/* 5 Status KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <AppKpi label="Pending Approvals" value={counts.pending} icon={<Clock className="w-4 h-4 text-warning-foreground" />} bg="bg-warning/15" />
        <AppKpi label="Approved" value={counts.approved} icon={<CheckCircle2 className="w-4 h-4 text-success" />} bg="bg-success/10" />
        <AppKpi label="Rejected" value={counts.rejected} icon={<XCircle className="w-4 h-4 text-destructive" />} bg="bg-destructive/10" />
        <AppKpi label="Adjusted" value={counts.adjusted} icon={<Pencil className="w-4 h-4 text-brand" />} bg="bg-brand/10" />
        <AppKpi label="Paid" value={counts.paid} icon={<Wallet className="w-4 h-4 text-info" />} bg="bg-info/10" />
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "pending", label: `Pending (${counts.pending})` },
            { id: "approved", label: `Approved (${counts.approved})` },
            { id: "rejected", label: `Rejected (${counts.rejected})` },
            { id: "adjusted", label: `Adjusted (${counts.adjusted})` },
            { id: "paid", label: `Paid (${counts.paid})` },
            { id: "all", label: `All (${records.length})` },
          ] as { id: TripApprovalStatus | "all"; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              statusTab === tab.id
                ? "bg-gradient-brand text-brand-foreground border-transparent shadow-brand"
                : "bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Split: Left Table + Right Trip Record Details Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Table */}
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-soft flex flex-wrap items-center gap-2">
            <select
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground"
            >
              <option value="all">Governorate</option>
              {Array.from(new Set(records.map((r) => r.governorate))).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={posFilter}
              onChange={(e) => setPosFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground"
            >
              <option value="all">Position</option>
              {Array.from(new Set(records.map((r) => r.position))).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee (name / ID)..."
                className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-input bg-background text-xs focus:outline-hidden focus:ring-1 focus:ring-brand"
              />
            </div>

            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onUpdateStatus(selectedIds, "approved");
                    setSelectedIds([]);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gradient-brand text-brand-foreground text-xs font-semibold shadow-brand"
                >
                  Bulk Approval ({selectedIds.length})
                </button>
                <button
                  onClick={() => handleReject(selectedIds)}
                  className="px-3 py-1.5 rounded-xl border border-destructive/30 text-destructive bg-destructive/10 text-xs font-semibold"
                >
                  Bulk Reject ({selectedIds.length})
                </button>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-border bg-card shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse text-xs">
                <thead>
                  <tr className="bg-sidebar text-sidebar-foreground">
                    <th className="py-2.5 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={filtered.length > 0 && selectedIds.length === filtered.length}
                        onChange={() =>
                          setSelectedIds(selectedIds.length === filtered.length ? [] : filtered.map((r) => r.id))
                        }
                        className="accent-brand rounded"
                      />
                    </th>
                    <th className="py-2.5 px-3 font-semibold">Employee</th>
                    <th className="py-2.5 px-3 font-semibold">Governorate</th>
                    <th className="py-2.5 px-3 font-semibold">Project / Site</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Days</th>
                    <th className="py-2.5 px-3 font-semibold text-end">Total (EGP)</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => {
                        setActiveId(r.id);
                        setAdjDays(r.tripDays);
                        setAdjRate(r.dailyRateEgp);
                        setAdjusting(false);
                      }}
                      className={`cursor-pointer transition-colors ${
                        activeRecord?.id === r.id
                          ? "bg-accent/80"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(r.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id],
                            )
                          }
                          className="accent-brand rounded"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-foreground">{r.employeeName}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {r.employeeCode} · {r.position}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1 text-foreground">
                          <MapPin className="w-3 h-3 text-brand" /> {r.governorate}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground max-w-[140px] truncate">
                        {r.projectSite}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold">{r.tripDays}</td>
                      <td className="py-2.5 px-3 text-end font-bold text-foreground">{r.totalEgp.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-center">
                        <StatusPill status={r.status} />
                      </td>
                      <td className="py-2.5 px-3 text-end" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onViewDetails(r.id)}
                            className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
                            title="Open Full Trip Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onUpdateStatus([r.id], "approved")}
                            className="p-1 rounded-lg hover:bg-success/15 text-success"
                            title="Approve"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleReject([r.id])}
                            className="p-1 rounded-lg hover:bg-destructive/15 text-destructive"
                            title="Reject"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Trip Record Details Drawer */}
        <div className="lg:col-span-4 rounded-3xl border border-border bg-card p-4 shadow-soft space-y-4">
          {activeRecord ? (
            <>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-display text-sm font-semibold text-foreground">Trip Record Details</h3>
                <StatusPill status={activeRecord.status} />
              </div>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-brand/15 text-brand font-bold flex items-center justify-center">
                  {activeRecord.employeeName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground">{activeRecord.employeeName}</div>
                  <div className="text-xs text-muted-foreground">
                    {activeRecord.employeeCode} · {activeRecord.position}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs bg-muted/40 rounded-2xl p-3 border border-border">
                <DetailRow label="Trip Period" value={`${activeRecord.startDate} – ${activeRecord.endDate} (${activeRecord.tripDays} days)`} />
                <DetailRow label="Governorate" value={activeRecord.governorate} />
                <DetailRow label="Project / Site" value={activeRecord.projectSite} />
                <DetailRow label="Daily Rate" value={`${activeRecord.dailyRateEgp} EGP`} />
                <DetailRow label="Total Allowance" value={`${activeRecord.totalEgp.toLocaleString()} EGP`} bold />
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => onUpdateStatus([activeRecord.id], "approved")}
                  className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-success text-success-foreground hover:opacity-95 text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                </button>
                <button
                  onClick={() => handleReject([activeRecord.id])}
                  className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-destructive text-destructive-foreground hover:opacity-95 text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  onClick={() => setAdjusting((v) => !v)}
                  className="inline-flex items-center justify-center gap-1 py-2 rounded-xl border border-brand/30 text-brand bg-brand/10 hover:bg-brand/20 text-xs font-semibold"
                >
                  <Pencil className="w-3.5 h-3.5" /> Adjust
                </button>
              </div>

              {adjusting && (
                <div className="p-3 rounded-2xl border border-brand/30 bg-accent/50 space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      <span className="text-[11px] text-muted-foreground">Days</span>
                      <input
                        type="number"
                        min={1}
                        value={adjDays}
                        onChange={(e) => setAdjDays(Number(e.target.value) || 1)}
                        className="w-full mt-0.5 px-2.5 py-1 rounded-lg border border-input bg-card"
                      />
                    </label>
                    <label>
                      <span className="text-[11px] text-muted-foreground">Rate (EGP)</span>
                      <input
                        type="number"
                        min={0}
                        value={adjRate}
                        onChange={(e) => setAdjRate(Number(e.target.value) || 0)}
                        className="w-full mt-0.5 px-2.5 py-1 rounded-lg border border-input bg-card"
                      />
                    </label>
                  </div>
                  <button
                    onClick={() => {
                      onAdjustRecord(activeRecord.id, adjDays, adjRate);
                      setAdjusting(false);
                      toast.success("Trip allowance adjusted");
                    }}
                    className="w-full py-1.5 rounded-xl bg-gradient-brand text-brand-foreground font-semibold shadow-brand"
                  >
                    Save Adjustment ({(adjDays * adjRate).toLocaleString()} EGP)
                  </button>
                </div>
              )}

              {/* Rejection Reason */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-foreground">
                  Rejection Reason <span className="text-destructive">*</span> (Required when rejecting)
                </label>
                <textarea
                  rows={2}
                  maxLength={250}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Select or enter rejection reason..."
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-xs focus:outline-hidden focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* Approval Activity (Audit History) */}
              <div className="space-y-2 pt-2 border-t border-border">
                <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-brand" /> Approval Activity (Audit History)
                </h4>
                <div className="space-y-2.5">
                  {activeRecord.auditHistory.map((ev, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-2 text-xs">
                      <div className="ps-3 border-s-2 border-brand/40 relative">
                        <span className="w-2 h-2 rounded-full bg-brand absolute -start-[5px] top-1" />
                        <div className="font-semibold text-foreground">{ev.title}</div>
                        <div className="text-[11px] text-muted-foreground">{ev.subtitle}</div>
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">{ev.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground">Select a record to inspect</div>
          )}
        </div>
      </div>
    </div>
  );
}

function AppKpi({ label, value, icon, bg }: { label: string; value: number; icon: React.ReactNode; bg: string }) {
  return (
    <div className={`${bg} rounded-2xl border border-border p-3 flex items-center gap-3`}>
      <div className="w-9 h-9 rounded-xl bg-card shadow-soft flex items-center justify-center shrink-0">{icon}</div>
      <div>
        <div className="font-display text-lg font-bold text-foreground leading-tight">{value}</div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function DetailRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={`text-end ${bold ? "font-bold text-brand" : "font-semibold text-foreground"}`}>
        {value}
      </span>
    </div>
  );
}
