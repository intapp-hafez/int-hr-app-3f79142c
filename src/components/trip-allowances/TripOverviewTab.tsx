import { useState } from "react";
import { Users, Calendar, Wallet, Clock, CheckCircle2, XCircle, BarChart3 } from "lucide-react";
import type { TripAllowanceRecord } from "./types";

type Props = {
  records: TripAllowanceRecord[];
  onNavigateTab: (tab: "daily" | "summary" | "approvals" | "rules") => void;
};

export function TripOverviewTab({ records, onNavigateTab }: Props) {
  const [month, setMonth] = useState("2026-12");

  const uniqueEmployees = new Set(records.map((r) => r.employeeId)).size;
  const totalDays = records.reduce((s, r) => s + r.tripDays, 0);
  const totalEgp = records.reduce((s, r) => s + r.totalEgp, 0);
  const pendingEgp = records.filter((r) => r.status === "pending").reduce((s, r) => s + r.totalEgp, 0);
  const approvedEgp = records
    .filter((r) => r.status === "approved" || r.status === "paid" || r.status === "adjusted")
    .reduce((s, r) => s + r.totalEgp, 0);
  const rejectedEgp = records.filter((r) => r.status === "rejected").reduce((s, r) => s + r.totalEgp, 0);

  const byPosition = [
    { label: "Drivers", amount: records.filter((r) => r.position === "Driver").reduce((s, r) => s + r.totalEgp, 0), highlight: false },
    { label: "Technicians", amount: records.filter((r) => r.position === "Technician").reduce((s, r) => s + r.totalEgp, 0), highlight: false },
    { label: "Engineers", amount: records.filter((r) => r.position === "Engineer").reduce((s, r) => s + r.totalEgp, 0), highlight: true },
    { label: "Project Directors", amount: records.filter((r) => r.position === "Project Director").reduce((s, r) => s + r.totalEgp, 0), highlight: false },
  ];

  const maxAmount = Math.max(1, ...byPosition.map((b) => b.amount));

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Trip Allowance Overview</h2>
          <p className="text-xs text-muted-foreground">
            Automated trip days and allowances for eligible employees (Drivers, Technicians, Engineers, Project Directors)
          </p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-xl border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-soft focus:outline-hidden focus:ring-1 focus:ring-brand"
        />
      </div>

      {/* 6 KPI Cards using brand & semantic palette */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <OverviewKpi
          value={uniqueEmployees.toLocaleString()}
          label="Employees on trips"
          icon={<Users className="w-5 h-5 text-brand" />}
          iconBg="bg-brand/15"
          borderBottom="border-b-brand"
          textColor="text-brand"
          onClick={() => onNavigateTab("summary")}
        />
        <OverviewKpi
          value={totalDays.toLocaleString()}
          label="Total trip days"
          icon={<Calendar className="w-5 h-5 text-info" />}
          iconBg="bg-info/15"
          borderBottom="border-b-info"
          textColor="text-info"
          onClick={() => onNavigateTab("daily")}
        />
        <OverviewKpi
          value={totalEgp.toLocaleString()}
          label="Total allowances · EGP"
          icon={<Wallet className="w-5 h-5 text-brand" />}
          iconBg="bg-accent"
          borderBottom="border-b-brand"
          textColor="text-foreground"
        />
        <OverviewKpi
          value={pendingEgp.toLocaleString()}
          label="Pending approval · EGP"
          icon={<Clock className="w-5 h-5 text-warning-foreground" />}
          iconBg="bg-warning/25"
          borderBottom="border-b-warning"
          textColor="text-warning-foreground"
          onClick={() => onNavigateTab("approvals")}
        />
        <OverviewKpi
          value={approvedEgp.toLocaleString()}
          label="Approved · EGP"
          icon={<CheckCircle2 className="w-5 h-5 text-success" />}
          iconBg="bg-success/15"
          borderBottom="border-b-success"
          textColor="text-success"
          onClick={() => onNavigateTab("approvals")}
        />
        <OverviewKpi
          value={rejectedEgp.toLocaleString()}
          label="Rejected · EGP"
          icon={<XCircle className="w-5 h-5 text-destructive" />}
          iconBg="bg-destructive/15"
          borderBottom="border-b-destructive"
          textColor="text-destructive"
          onClick={() => onNavigateTab("approvals")}
        />
      </div>

      {/* Horizontal Bar Chart: Allowances by job position */}
      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-brand" />
          <h3 className="font-display text-sm font-semibold text-foreground">Allowances by job position</h3>
        </div>

        <div className="space-y-3.5">
          {byPosition.map((bar) => {
            const pct = Math.max(8, Math.round((bar.amount / maxAmount) * 100));
            return (
              <div key={bar.label} className="grid grid-cols-12 items-center gap-3">
                <span className="col-span-4 sm:col-span-2 text-xs font-medium text-muted-foreground text-end">
                  {bar.label}
                </span>
                <div className="col-span-8 sm:col-span-10 bg-muted rounded-xl h-8 overflow-hidden flex items-center">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-e-xl flex items-center justify-end pe-3 text-xs font-bold transition-all ${
                      bar.highlight
                        ? "bg-gradient-brand text-brand-foreground shadow-brand"
                        : "bg-brand/75 text-brand-foreground"
                    }`}
                  >
                    {bar.amount.toLocaleString()} EGP
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center text-[11px] font-semibold text-muted-foreground pt-1">Allowance Value (EGP)</div>
      </div>
    </div>
  );
}

function OverviewKpi({
  value,
  label,
  icon,
  iconBg,
  borderBottom,
  textColor,
  onClick,
}: {
  value: string;
  label: string;
  icon: React.ReactNode;
  iconBg: string;
  borderBottom: string;
  textColor: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-3xl border border-border bg-card border-b-4 ${borderBottom} p-4 shadow-soft flex items-center gap-4 ${
        onClick ? "cursor-pointer hover:border-brand/40 transition-all" : ""
      }`}
    >
      <div className={`w-12 h-12 rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>{icon}</div>
      <div>
        <div className={`font-display text-2xl font-bold tracking-tight ${textColor}`}>{value}</div>
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
