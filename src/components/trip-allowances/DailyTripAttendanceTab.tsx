import { useState, useMemo } from "react";
import {
  Users,
  Calendar,
  Wallet,
  Clock,
  MapPin,
  CheckCircle2,
  Eye,
  Check,
  X,
  Download,
  RefreshCw,
  Filter,
  RotateCcw,
} from "lucide-react";
import type { TripAllowanceRecord, TripApprovalStatus } from "./types";

type Props = {
  records: TripAllowanceRecord[];
  onViewDetails: (recordId: string) => void;
  onUpdateStatus: (ids: string[], status: TripApprovalStatus) => void;
};

export function DailyTripAttendanceTab({ records, onViewDetails, onUpdateStatus }: Props) {
  const [govFilter, setGovFilter] = useState("all");
  const [posFilter, setPosFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const governorates = useMemo(() => Array.from(new Set(records.map((r) => r.governorate))), [records]);
  const positions = useMemo(() => Array.from(new Set(records.map((r) => r.position))), [records]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (govFilter !== "all" && r.governorate !== govFilter) return false;
      if (posFilter !== "all" && r.position !== posFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [records, govFilter, posFilter, statusFilter]);

  const totalDays = filtered.reduce((s, r) => s + r.tripDays, 0);
  const totalEgp = filtered.reduce((s, r) => s + r.totalEgp, 0);
  const pendingCount = filtered.filter((r) => r.status === "pending").length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((r) => r.id));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-foreground">Daily Trip Attendance</h2>
        <p className="text-xs text-muted-foreground">
          Automatically generated trip records from GPS-verified employee check-ins outside Cairo and Giza.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <PastelKpi value={String(filtered.length)} label="Trip Records (Selected Period)" bg="bg-accent/60" icon={<Users className="w-5 h-5 text-brand" />} />
        <PastelKpi value={`${totalDays} Days`} label="Total Trip Days" bg="bg-info/10" icon={<Calendar className="w-5 h-5 text-info" />} />
        <PastelKpi value={`${totalEgp.toLocaleString()} EGP`} label="Total Allowance" bg="bg-success/10" icon={<Wallet className="w-5 h-5 text-success" />} />
        <PastelKpi value={String(pendingCount)} label="Pending Approval" bg="bg-warning/15" icon={<Clock className="w-5 h-5 text-warning-foreground" />} />
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-border bg-card p-3.5 shadow-soft flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[140px]">
          <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Governorate</label>
          <select
            value={govFilter}
            onChange={(e) => setGovFilter(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-brand"
          >
            <option value="all">All Governorates</option>
            {governorates.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[140px]">
          <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Position</label>
          <select
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-brand"
          >
            <option value="all">All Positions</option>
            {positions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[140px]">
          <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-brand"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-brand text-brand-foreground text-xs font-semibold shadow-brand hover:opacity-95"
          >
            <Filter className="w-3.5 h-3.5" /> Apply Filters
          </button>
          <button
            type="button"
            onClick={() => {
              setGovFilter("all");
              setPosFilter("all");
              setStatusFilter("all");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-muted-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-3xl border border-border bg-card shadow-soft overflow-hidden">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-border">
          <span className="text-xs font-bold text-foreground">{filtered.length} Records Found</span>
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                onClick={() => {
                  onUpdateStatus(selectedIds, "approved");
                  setSelectedIds([]);
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-brand text-brand-foreground text-xs font-semibold shadow-brand"
              >
                Approve Selected ({selectedIds.length})
              </button>
            )}
            <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold text-foreground">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="bg-sidebar text-sidebar-foreground">
                <th className="py-2.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleAll}
                    className="rounded accent-brand"
                  />
                </th>
                <th className="py-2.5 px-4 font-semibold">Employee</th>
                <th className="py-2.5 px-4 font-semibold">Location</th>
                <th className="py-2.5 px-4 font-semibold">EGP</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(rec.id)}
                      onChange={() => toggleSelect(rec.id)}
                      className="rounded accent-brand"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-brand/15 text-brand font-bold flex items-center justify-center text-[11px]">
                        {rec.employeeName
                          .split(" ")
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                      <div>
                        <div className="font-bold text-foreground">{rec.employeeName}</div>
                        <div className="text-[11px] text-muted-foreground">{rec.position}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-foreground flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand" /> {rec.governorate}
                    </div>
                    <div className="text-[11px] text-success flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="w-3 h-3" /> GPS verified
                    </div>
                  </td>
                  <td className="py-3 px-4 font-bold text-foreground">{rec.dailyRateEgp}</td>
                  <td className="py-3 px-4">
                    <StatusPill status={rec.status} />
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onViewDetails(rec.id)}
                        className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground"
                        title="View Trip Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onUpdateStatus([rec.id], "approved")}
                        className="p-1.5 rounded-lg bg-success/15 hover:bg-success/25 text-success"
                        title="Approve"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onUpdateStatus([rec.id], "rejected")}
                        className="p-1.5 rounded-lg bg-destructive/15 hover:bg-destructive/25 text-destructive"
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
  );
}

function PastelKpi({ value, label, bg, icon }: { value: string; label: string; bg: string; icon: React.ReactNode }) {
  return (
    <div className={`${bg} rounded-2xl border border-border p-3.5 flex items-center gap-3`}>
      <div className="w-10 h-10 rounded-xl bg-card shadow-soft flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <div className="font-display text-lg font-bold text-foreground leading-tight">{value}</div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: TripApprovalStatus }) {
  const styles: Record<TripApprovalStatus, string> = {
    pending: "bg-warning/20 text-warning-foreground border-warning/30",
    approved: "bg-success/15 text-success border-success/30",
    rejected: "bg-destructive/15 text-destructive border-destructive/30",
    adjusted: "bg-brand/15 text-brand border-brand/30",
    paid: "bg-info/15 text-info border-info/30",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${styles[status]}`}>
      {status}
    </span>
  );
}
