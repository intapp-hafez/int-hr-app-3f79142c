import { useMemo, useState } from "react";
import {
  Briefcase,
  Users,
  CalendarCheck,
  MailCheck,
  UserPlus,
  FilePlus2,
  CheckCircle2,
  Search,
  Filter,
  Calendar,
  Mail,
  UserCheck,
  Rocket,
  Clock,
  Target,
  TrendingDown,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { RecruitmentDonut } from "./RecruitmentCharts";
import type { CandidateItem, InterviewItem, JobRequisition, OfferItem } from "./types";

type Props = {
  requisitions: JobRequisition[];
  candidates: CandidateItem[];
  interviews: InterviewItem[];
  offers: OfferItem[];
  onViewAllRequisitions: () => void;
  onOpenRequisition?: (req: JobRequisition) => void;
};

const STATUS_STYLE: Record<string, string> = {
  "In Progress": "bg-brand/10 text-brand border-brand/20",
  Interviewing: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  Sourcing: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  Approved: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  Closed: "bg-muted text-muted-foreground border-border",
};

export function RecruitmentDashboardTab({
  requisitions,
  candidates,
  interviews,
  offers,
  onViewAllRequisitions,
  onOpenRequisition,
}: Props) {
  const [period, setPeriod] = useState("This Month (Dec 1 – Dec 9, 2026)");
  const [department, setDepartment] = useState("all");
  const [jobTitle, setJobTitle] = useState("all");
  const [pipelineMode, setPipelineMode] = useState<"count" | "conversion">("count");

  const departments = useMemo(
    () => Array.from(new Set(requisitions.map((r) => r.department))).sort(),
    [requisitions],
  );
  const jobTitles = useMemo(
    () =>
      Array.from(
        new Set(
          requisitions
            .filter((r) => department === "all" || r.department === department)
            .map((r) => r.title),
        ),
      ).sort(),
    [requisitions, department],
  );

  const filteredReqs = useMemo(
    () =>
      requisitions.filter(
        (r) =>
          (department === "all" || r.department === department) &&
          (jobTitle === "all" || r.title === jobTitle),
      ),
    [requisitions, department, jobTitle],
  );

  const isUnfiltered = department === "all" && jobTitle === "all";

  const stats = useMemo(() => {
    if (isUnfiltered) {
      return {
        openReqs: 24,
        totalCandidates: 318,
        interviews: 56,
        offers: 18,
        hired: 12,
        inProcess: 8,
        remaining: 4,
        avgDays: 28,
        costPerHire: 1320,
      };
    }
    const openReqs = filteredReqs.reduce((acc, r) => acc + r.openings, 0);
    const hired = filteredReqs.reduce((acc, r) => acc + r.hired, 0);
    const totalCandidates = filteredReqs.reduce((acc, r) => acc + r.candidates, 0);
    const deptInterviews = interviews.filter(
      (i) =>
        (department === "all" || i.department === department) &&
        (jobTitle === "all" || i.jobTitle === jobTitle),
    ).length;
    const deptOffers = offers.filter(
      (o) =>
        (department === "all" || o.department === department) &&
        (jobTitle === "all" || o.jobTitle === jobTitle),
    ).length;
    const remaining = Math.max(0, openReqs - hired);
    const inProcess = Math.max(1, Math.round(remaining * 0.65));
    const avgDays = filteredReqs.length
      ? Math.round(filteredReqs.reduce((a, r) => a + r.daysOpen, 0) / filteredReqs.length)
      : 0;
    const costPerHire = filteredReqs.length
      ? Math.round(filteredReqs.reduce((a, r) => a + r.costPerHire, 0) / filteredReqs.length)
      : 0;

    return {
      openReqs,
      totalCandidates,
      interviews: Math.max(deptInterviews, Math.round(totalCandidates * 0.18)),
      offers: Math.max(deptOffers, Math.round(hired * 1.4)),
      hired,
      inProcess,
      remaining: Math.max(0, remaining - inProcess),
      avgDays,
      costPerHire,
    };
  }, [isUnfiltered, filteredReqs, interviews, offers, department, jobTitle]);

  const pipelineStages = useMemo(() => {
    const base = isUnfiltered
      ? [24, 22, 318, 126, 56, 18, 12, 12]
      : [
          stats.openReqs,
          Math.max(0, stats.openReqs - 1),
          stats.totalCandidates,
          Math.round(stats.totalCandidates * 0.4),
          stats.interviews,
          stats.offers,
          stats.hired,
          stats.hired,
        ];
    const top = Math.max(1, base[2]);
    return [
      { label: "Requisition", count: base[0], icon: FilePlus2 },
      { label: "Approval", count: base[1], icon: CheckCircle2 },
      { label: "Sourcing", count: base[2], icon: Search },
      { label: "Screening", count: base[3], icon: Filter },
      { label: "Interview", count: base[4], icon: Calendar },
      { label: "Offer", count: base[5], icon: Mail },
      { label: "Hiring", count: base[6], icon: UserCheck },
      { label: "Onboarding", count: base[7], icon: Rocket },
    ].map((s, idx) => ({
      ...s,
      pct: idx < 2 ? "100%" : `${Math.round((s.count / top) * 100)}%`,
    }));
  }, [isUnfiltered, stats]);

  const deptBars = useMemo(() => {
    if (isUnfiltered) {
      return [
        { department: "IT", count: 8 },
        { department: "Operations", count: 5 },
        { department: "Sales", count: 4 },
        { department: "Finance", count: 3 },
        { department: "HR", count: 2 },
        { department: "Marketing", count: 2 },
      ];
    }
    const map = new Map<string, number>();
    for (const r of filteredReqs) {
      map.set(r.department, (map.get(r.department) ?? 0) + r.openings);
    }
    return Array.from(map.entries())
      .map(([dept, count]) => ({ department: dept, count }))
      .sort((a, b) => b.count - a.count);
  }, [isUnfiltered, filteredReqs]);

  const maxDeptCount = Math.max(1, ...deptBars.map((d) => d.count));

  const progressTotal = Math.max(1, stats.hired + stats.inProcess + stats.remaining);
  const progressSlices = [
    {
      label: `Hired (${stats.hired})`,
      count: stats.hired,
      pct: Math.round((stats.hired / progressTotal) * 100),
      color: "#ea580c",
    },
    {
      label: `In Process (${stats.inProcess})`,
      count: stats.inProcess,
      pct: Math.round((stats.inProcess / progressTotal) * 100),
      color: "#94a3b8",
    },
    {
      label: `Remaining (${stats.remaining})`,
      count: stats.remaining,
      pct: Math.max(0, 100 - Math.round((stats.hired / progressTotal) * 100) - Math.round((stats.inProcess / progressTotal) * 100)),
      color: "#e2e8f0",
    },
  ];

  const kpis = [
    { label: "Open Requisitions", value: stats.openReqs, icon: Briefcase },
    { label: "Total Candidates", value: stats.totalCandidates, icon: Users },
    { label: "Interviews", value: stats.interviews, icon: CalendarCheck },
    { label: "Offers", value: stats.offers, icon: MailCheck },
    { label: "Hired", value: stats.hired, icon: UserPlus },
  ];

  return (
    <div className="space-y-4">
      {/* Top Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs outline-none focus:ring-2 focus:ring-brand/30"
        >
          <option>This Month (Dec 1 – Dec 9, 2026)</option>
          <option>Last 30 Days</option>
          <option>Q4 2026 (Oct – Dec)</option>
          <option>Full Year 2026</option>
        </select>

        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setJobTitle("all");
          }}
          className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs outline-none focus:ring-2 focus:ring-brand/30"
        >
          <option value="all">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs outline-none focus:ring-2 focus:ring-brand/30"
        >
          <option value="all">All Job Titles</option>
          {jobTitles.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {(department !== "all" || jobTitle !== "all") && (
          <button
            type="button"
            onClick={() => {
              setDepartment("all");
              setJobTitle("all");
            }}
            className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Reset
          </button>
        )}
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-muted-foreground">{k.label}</p>
                <p className="text-2xl font-bold tracking-tight text-foreground">{k.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 8-Stage Recruitment Pipeline */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Recruitment Pipeline</h2>
          <div className="inline-flex rounded-xl border border-border bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPipelineMode("count")}
              className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                pipelineMode === "count"
                  ? "bg-gradient-brand text-brand-foreground shadow-brand"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Count
            </button>
            <button
              type="button"
              onClick={() => setPipelineMode("conversion")}
              className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                pipelineMode === "conversion"
                  ? "bg-gradient-brand text-brand-foreground shadow-brand"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Conversion
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {pipelineStages.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.label}
                className="flex flex-col items-center justify-center rounded-xl border border-border/70 bg-muted/35 px-2.5 py-3 text-center transition-colors hover:border-brand/40 hover:bg-brand/5"
              >
                <Icon className="mb-1.5 h-4 w-4 text-brand" />
                <span className="text-[11px] font-medium text-muted-foreground">{stage.label}</span>
                <span className="mt-0.5 text-lg font-bold text-foreground">
                  {pipelineMode === "count" ? stage.count : stage.pct}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Middle 3-column Analytics Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Hiring Progress */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Hiring Progress</h3>
          <div className="flex items-center gap-5">
            <RecruitmentDonut
              slices={progressSlices}
              centerValue={String(stats.hired)}
              centerLabel="Hired"
              size={128}
            />
            <div className="flex-1 space-y-2 text-xs">
              {progressSlices.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: s.color }} />
                    {s.label}
                  </span>
                  <span className="font-semibold text-foreground">{s.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Time to Hire */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h3 className="text-sm font-semibold text-foreground">Time to Hire</h3>
          <div className="my-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <p className="text-3xl font-bold leading-none text-foreground">{stats.avgDays}</p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">days average</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">vs. Previous Period</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                <TrendingDown className="h-3.5 w-3.5" />
                -22%
              </span>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Measured from requisition approval to signed offer acceptance.
          </p>
        </div>

        {/* Offer Acceptance Rate */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h3 className="text-sm font-semibold text-foreground">Offer Acceptance Rate</h3>
          <div className="my-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <p className="text-3xl font-bold leading-none text-foreground">
                  {(() => {
                    const decided = offers.filter((o) => o.status !== "Pending");
                    if (!decided.length) return "92%";
                    const accepted = decided.filter((o) => o.status === "Accepted").length;
                    return `${Math.round((accepted / decided.length) * 100)}%`;
                  })()}
                </p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">offers accepted</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">vs. Previous Period</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" />
                +4 pp
              </span>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Tracks accepted vs. declined job offers across {candidates.length} active pipeline candidates.
          </p>
        </div>
      </div>

      {/* Bottom 2-column Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Open Requisitions by Department */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-5">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Open Requisitions by Department</h3>
          <div className="space-y-3">
            {deptBars.map((d) => {
              const widthPct = Math.max(8, Math.round((d.count / maxDeptCount) * 100));
              return (
                <div key={d.department} className="grid grid-cols-[90px_1fr_28px] items-center gap-2.5 text-xs">
                  <span className="truncate text-right font-medium text-muted-foreground">
                    {d.department}
                  </span>
                  <div className="h-3.5 overflow-hidden rounded-full bg-muted/60">
                    <div
                      className="h-full rounded-full bg-gradient-brand transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <span className="font-semibold text-foreground">{d.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Requisitions */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Recent Requisitions</h3>
            <button
              type="button"
              onClick={onViewAllRequisitions}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Req ID</th>
                  <th className="py-2 pr-3 font-semibold">Job Title</th>
                  <th className="py-2 pr-3 font-semibold">Department</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 text-center font-semibold">Candidates</th>
                  <th className="py-2 font-semibold">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredReqs.slice(0, 5).map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => onOpenRequisition?.(r)}
                    className={onOpenRequisition ? "cursor-pointer hover:bg-muted/40" : "hover:bg-muted/30"}
                  >
                    <td className="py-2.5 pr-3 font-semibold text-brand">{r.id}</td>
                    <td className="py-2.5 pr-3 font-medium text-foreground">{r.title}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{r.department}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          STATUS_STYLE[r.status] ?? "bg-muted text-muted-foreground border-border"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-center font-semibold text-foreground">{r.candidates}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-gradient-brand"
                            style={{ width: `${r.progress}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold text-muted-foreground">
                          {r.progress}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
