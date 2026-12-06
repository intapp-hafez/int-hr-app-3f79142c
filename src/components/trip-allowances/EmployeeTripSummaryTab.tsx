import { useState, useMemo } from "react";
import { Calendar, Coins, CheckCircle2, Clock, XCircle, Search, Download, CheckCheck, Eye, Check, X } from "lucide-react";
import type { TripAllowanceRecord, TripApprovalStatus } from "./types";
import { StatusPill } from "./DailyTripAttendanceTab";

type Props = {
  records: TripAllowanceRecord[];
  onViewDetails: (recordId: string) => void;
  onUpdateStatus: (ids: string[], status: TripApprovalStatus) => void;
};

export function EmployeeTripSummaryTab({ records, onViewDetails, onUpdateStatus }: Props) {
  const [posFilter, setPosFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("2026-12");

  const positions = useMemo(() => Array.from(new Set(records.map((r) => r.position))), [records]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (posFilter !== "all" && r.position !== posFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return r.employeeName.toLowerCase().includes(q) || r.employeeCode.toLowerCase().includes(q);
      }
      return true;
    });
  }, [records, posFilter, statusFilter, search]);

  const totalDays = filtered.reduce((s, r) => s + r.tripDays, 0);
  const totalAllowance = filtered.reduce((s, r) => s + r.totalEgp, 0);
  const approvedTotal = filtered.filter((r) => r.status === "approved" || r.status === "paid").reduce((s, r) => s + r.totalEgp, 0);
  const pendingTotal = filtered.filter((r) => r.status === "pending").reduce((s, r) => s + r.totalEgp, 0);
  const rejectedTotal = filtered.filter((r) => r.status === "rejected").reduce((s, r) => s + r.totalEgp, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Employee Trip Summary</h2>
          <p className="text-xs text-muted-foreground">
            Monthly allowance calculations per employee based on verified trips outside Cairo and Giza.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Period</span>
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-input bg-card text-xs font-semibold text-foreground focus:outline-hidden focus:ring-1 focus:ring-brand"
          />
        </div>
      </div>

      {/* 5 Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <SummaryKpi label="Total Trip Days" value={`${totalDays} Days`} icon={<Calendar className="w-4 h-4 text-brand" />} bg="bg-accent/60" />
        <SummaryKpi label="Total Allowance" value={`${totalAllowance.toLocaleString()} EGP`} icon={<Coins className="w-4 h-4 text-brand" />} bg="bg-brand/10" />
        <SummaryKpi label="Approved" value={`${approvedTotal.toLocaleString()} EGP`} icon={<CheckCircle2 className="w-4 h-4 text-success" />} bg="bg-success/10" />
        <SummaryKpi label="Pending" value={`${pendingTotal.toLocaleString()} EGP`} icon={<Clock className="w-4 h-4 text-warning-foreground" />} bg="bg-warning/15" />
        <SummaryKpi label="Rejected" value={`${rejectedTotal.toLocaleString()} EGP`} icon={<XCircle className="w-4 h-4 text-destructive" />} bg="bg-destructive/10" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-input bg-card text-xs text-foreground"
          >
            <option value="all">All Positions</option>
            {positions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-input bg-card text-xs text-foreground"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by employee name..."
              className="ps-8 pe-3 py-1.5 rounded-xl border border-input bg-card text-xs w-56 focus:outline-hidden focus:ring-1 focus:ring-brand"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          <button
            onClick={() => onUpdateStatus(filtered.filter((r) => r.status === "pending").map((r) => r.id), "approved")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-brand text-brand-foreground text-xs font-semibold shadow-brand hover:opacity-95"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Bulk Approve
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl border border-border bg-card shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="bg-sidebar text-sidebar-foreground">
                <th className="py-2.5 px-4 font-semibold">Employee</th>
                <th className="py-2.5 px-4 font-semibold">Position</th>
                <th className="py-2.5 px-4 font-semibold text-center">Days</th>
                <th className="py-2.5 px-4 font-semibold text-center">Rate (EGP/Day)</th>
                <th className="py-2.5 px-4 font-semibold text-end">Total (EGP)</th>
                <th className="py-2.5 px-4 font-semibold text-center">Status</th>
                <th className="py-2.5 px-4 font-semibold text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">{r.employeeName}</div>
                    <div className="text-[11px] text-muted-foreground">{r.employeeCode}</div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">{r.position}</td>
                  <td className="py-3 px-4 text-center font-semibold">{r.tripDays}</td>
                  <td className="py-3 px-4 text-center font-mono">{r.dailyRateEgp}</td>
                  <td className="py-3 px-4 text-end font-bold text-foreground">
                    {r.totalEgp.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => onViewDetails(r.id)}
                        className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onUpdateStatus([r.id], "approved")}
                        className="p-1.5 rounded-lg bg-success/15 hover:bg-success/25 text-success"
                        title="Approve"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onUpdateStatus([r.id], "rejected")}
                        className="p-1.5 rounded-lg bg-destructive/15 hover:bg-destructive/25 text-destructive"
                        title="Reject"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="bg-accent/70 font-bold text-foreground">
                <td className="py-3 px-4" colSpan={2}>
                  Total
                </td>
                <td className="py-3 px-4 text-center">{totalDays}</td>
                <td className="py-3 px-4 text-center">—</td>
                <td className="py-3 px-4 text-end text-brand">{totalAllowance.toLocaleString()} EGP</td>
                <td className="py-3 px-4 text-center">—</td>
                <td className="py-3 px-4 text-end">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Formula Summary Bar */}
      <div className="rounded-3xl border border-border bg-card p-4 shadow-soft flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <div className="font-display font-bold text-foreground">Calculation Summary</div>
          <div className="text-[11px] text-muted-foreground">{period}</div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl border border-border bg-muted/40 text-center">
            <div className="font-bold text-foreground">{totalDays} Days</div>
            <div className="text-[10px] text-muted-foreground">Total Trip Days</div>
          </div>
          <span className="font-bold text-muted-foreground">×</span>
          <div className="px-4 py-2 rounded-xl border border-border bg-muted/40 text-center">
            <div className="font-bold text-foreground">(Position Rates)</div>
            <div className="text-[10px] text-muted-foreground">250 – 600 EGP / Day</div>
          </div>
          <span className="font-bold text-muted-foreground">=</span>
          <div className="px-4 py-2 rounded-xl border border-brand/30 bg-brand/10 text-center">
            <div className="font-display font-bold text-brand text-sm">
              {totalAllowance.toLocaleString()} EGP
            </div>
            <div className="text-[10px] text-brand">Total Trip Allowance</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryKpi({ label, value, icon, bg }: { label: string; value: string; icon: React.ReactNode; bg: string }) {
  return (
    <div className={`${bg} rounded-2xl border border-border p-3 flex items-center gap-3`}>
      <div className="w-9 h-9 rounded-xl bg-card shadow-soft flex items-center justify-center shrink-0">{icon}</div>
      <div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="font-display text-sm font-bold text-foreground">{value}</div>
      </div>
    </div>
  );
}
