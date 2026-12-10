import { useMemo, useState } from "react";
import {
  Users,
  Briefcase,
  CheckCircle2,
  Clock,
  Target,
  Filter,
  Download,
  RotateCcw,
  FileText,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RecruitmentDonut, TimeToHireAreaChart } from "./RecruitmentCharts";
import {
  DEMOGRAPHICS_DATA,
  OPEN_POSITIONS_BY_DEPT,
  RECRUITER_METRICS,
  SOURCE_METRICS,
  TIME_TO_HIRE_TREND,
  VACANCY_AGING_BUCKETS,
} from "./mockData";
import type { JobRequisition } from "./types";

type ReportSubTab =
  | "overview"
  | "funnel"
  | "recruiter"
  | "aging"
  | "interviews"
  | "offers"
  | "detailed";

type DemographicView = "Gender" | "Age" | "Education";

const REPORT_SUBTABS: { id: ReportSubTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "funnel", label: "Funnel & Conversion" },
  { id: "recruiter", label: "Recruiter Performance" },
  { id: "aging", label: "Vacancy Aging" },
  { id: "interviews", label: "Interview Outcomes" },
  { id: "offers", label: "Offers & Acceptance" },
  { id: "detailed", label: "Detailed Reports" },
];

export function RecruitmentReportsTab({ requisitions }: { requisitions: JobRequisition[] }) {
  const [subTab, setSubTab] = useState<ReportSubTab>("overview");
  const [period, setPeriod] = useState("Jan 1, 2026 – Dec 9, 2026");
  const [department, setDepartment] = useState("all");
  const [jobTitle, setJobTitle] = useState("all");
  const [hiringManager, setHiringManager] = useState("all");
  const [source, setSource] = useState("all");
  const [demoView, setDemoView] = useState<DemographicView>("Gender");

  const departments = useMemo(
    () => Array.from(new Set(requisitions.map((r) => r.department))).sort(),
    [requisitions],
  );
  const managers = useMemo(
    () => Array.from(new Set(requisitions.map((r) => r.hiringManager))).sort(),
    [requisitions],
  );
  const jobTitles = useMemo(
    () => Array.from(new Set(requisitions.map((r) => r.title))).sort(),
    [requisitions],
  );

  const exportCsv = () => {
    const headers = ["Recruiter", "Applications", "Hires", "Time to Hire (Days)", "Conversion %"];
    const rows = RECRUITER_METRICS.map((r) => [
      r.recruiter,
      r.applications,
      r.hires,
      r.timeToHireDays,
      `${r.conversionPct}%`,
    ]);
    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recruitment-analytics-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported recruitment analytics report (CSV)");
  };

  const resetFilters = () => {
    setPeriod("Jan 1, 2026 – Dec 9, 2026");
    setDepartment("all");
    setJobTitle("all");
    setHiringManager("all");
    setSource("all");
  };

  const funnelStages = [
    { label: "Applications", count: 3842, pct: "100%", width: "100%", color: "#ea580c" },
    { label: "Screened", count: 1126, pct: "29.3%", width: "84%", color: "#f97316" },
    { label: "Interviewed", count: 548, pct: "14.3%", width: "69%", color: "#fb923c" },
    { label: "Shortlisted", count: 389, pct: "10.1%", width: "56%", color: "#fdba74" },
    { label: "Offered", count: 236, pct: "6.1%", width: "44%", color: "#94a3b8" },
    { label: "Hired", count: 212, pct: "5.5%", width: "36%", color: "#475569" },
  ];

  const interviewSlices = [
    { label: "Passed", count: 389, pct: 71, color: "#ea580c" },
    { label: "On Hold", count: 88, pct: 16, color: "#cbd5e1" },
    { label: "Rejected", count: 71, pct: 13, color: "#64748b" },
  ];

  const acceptanceSlices = [
    { label: "Accepted", count: 217, pct: 92, color: "#ea580c" },
    { label: "Declined", count: 19, pct: 8, color: "#e2e8f0" },
  ];

  const maxAging = Math.max(1, ...VACANCY_AGING_BUCKETS.map((b) => b.count));
  const maxDeptOpen = Math.max(1, ...OPEN_POSITIONS_BY_DEPT.map((d) => d.count));
  const maxSourceApps = Math.max(1, ...SOURCE_METRICS.map((s) => s.applications));

  const kpis = [
    { label: "Total Applications", value: "3,842", delta: "+18% vs. prior period", positive: true, icon: Users },
    { label: "Open Vacancies", value: "68", delta: "-12% vs. prior period", positive: false, icon: Briefcase },
    { label: "Hires", value: "212", delta: "+24% vs. prior period", positive: true, icon: CheckCircle2 },
    { label: "Time to Hire (Avg)", value: "27 days", delta: "-6 days vs. prior period", positive: true, icon: Clock },
    { label: "Offer Acceptance Rate", value: "92%", delta: "+4 pp vs. prior period", positive: true, icon: Target },
    { label: "Funnel Conversion", value: "5.5%", delta: "+1.2 pp vs. prior period", positive: true, icon: Filter },
  ];

  return (
    <div className="space-y-4">
      {/* Report Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-card p-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option>Jan 1, 2026 – Dec 9, 2026</option>
            <option>Last 90 Days</option>
            <option>Last 30 Days</option>
          </select>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-brand/30"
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
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">All Job Titles</option>
            {jobTitles.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={hiringManager}
            onChange={(e) => setHiringManager(e.target.value)}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">All Hiring Managers</option>
            {managers.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">All Sources</option>
            {SOURCE_METRICS.map((s) => (
              <option key={s.source} value={s.source}>
                {s.source}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Report Sub-Tabs (7 tabs from Mockup 3) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {REPORT_SUBTABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? "bg-gradient-brand text-brand-foreground shadow-brand"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Icon className="h-4 w-4 text-brand" />
                <span className="truncate">{k.label}</span>
              </div>
              <p className="mt-1.5 text-2xl font-bold text-foreground">{k.value}</p>
              <p
                className={`mt-1 text-[11px] font-semibold ${
                  k.positive ? "text-emerald-600 dark:text-emerald-400" : "text-brand"
                }`}
              >
                {k.delta}
              </p>
            </div>
          );
        })}
      </div>

      {/* Overview & Focused Sub-Tab Content */}
      {(subTab === "overview" || subTab === "funnel") && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Recruitment Funnel */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-5">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Recruitment Funnel</h3>
            <div className="space-y-2">
              {funnelStages.map((s) => (
                <div key={s.label} className="grid grid-cols-[1fr_130px] items-center gap-3">
                  <div className="flex justify-center">
                    <div
                      className="flex h-8 items-center justify-center rounded-md text-xs font-bold text-white shadow-2xs transition-all"
                      style={{ width: s.width, backgroundColor: s.color }}
                    >
                      {s.count.toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{s.label}</span>
                    <span className="text-muted-foreground">({s.pct})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Time to Hire Trend (Mockup 1) */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-3">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Time to Hire</h3>
                <p className="mt-1 text-2xl font-bold text-foreground">27 days</p>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                -18% vs prior
              </span>
            </div>
            <TimeToHireAreaChart data={TIME_TO_HIRE_TREND} />
          </div>

          {/* Source Effectiveness (Mockup 1) */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Source Effectiveness</h3>
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-[90px_1fr_44px_38px_46px] gap-2 text-[11px] font-semibold text-muted-foreground">
                <span>Source</span>
                <span>Volume</span>
                <span className="text-right">Apps</span>
                <span className="text-right">Hires</span>
                <span className="text-right">Rate</span>
              </div>
              {SOURCE_METRICS.map((s) => (
                <div
                  key={s.source}
                  className="grid grid-cols-[90px_1fr_44px_38px_46px] items-center gap-2"
                >
                  <span className="truncate font-medium text-foreground">{s.source}</span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-brand"
                      style={{ width: `${Math.round((s.applications / maxSourceApps) * 100)}%` }}
                    />
                  </div>
                  <span className="text-right font-medium text-foreground">{s.applications}</span>
                  <span className="text-right font-medium text-foreground">{s.hires}</span>
                  <span className="text-right font-semibold text-brand">{s.hireRatePct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(subTab === "overview" || subTab === "aging") && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Candidate Demographics (Mockup 3) */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Candidate Demographics</h3>
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-0.5 text-[11px]">
                {(["Gender", "Age", "Education"] as DemographicView[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setDemoView(v)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                      demoView === v
                        ? "bg-gradient-brand text-brand-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-5">
              <RecruitmentDonut
                slices={DEMOGRAPHICS_DATA[demoView]}
                centerValue="3,842"
                centerLabel="Candidates"
                size={132}
              />
              <div className="flex-1 space-y-2 text-xs">
                {DEMOGRAPHICS_DATA[demoView].map((d) => (
                  <div key={d.label} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: d.color }} />
                      {d.label}
                    </span>
                    <span className="font-semibold text-foreground">
                      {d.pct}% ({d.count.toLocaleString()})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Vacancy Aging (Mockup 3) */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Vacancy Aging (Open Positions)</h3>
            <div className="flex h-36 items-end justify-between gap-3 pt-4">
              {VACANCY_AGING_BUCKETS.map((b) => {
                const hPct = Math.max(12, Math.round((b.count / maxAging) * 100));
                return (
                  <div key={b.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-xs font-bold text-foreground">{b.count}</span>
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        className="w-8 rounded-t-md bg-gradient-brand transition-all"
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span className="text-center text-[10px] font-medium text-muted-foreground">
                      {b.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Open Positions by Department (Mockup 1) */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft lg:col-span-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Open Positions by Department</h3>
              <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
                38 Open
              </span>
            </div>
            <div className="space-y-2.5">
              {OPEN_POSITIONS_BY_DEPT.map((d) => (
                <div
                  key={d.department}
                  className="grid grid-cols-[80px_1fr_24px] items-center gap-2 text-xs"
                >
                  <span className="truncate text-right font-medium text-muted-foreground">
                    {d.department}
                  </span>
                  <div className="h-3 overflow-hidden rounded-full bg-muted/60">
                    <div
                      className="h-full rounded-full bg-gradient-brand"
                      style={{ width: `${Math.round((d.count / maxDeptOpen) * 100)}%` }}
                    />
                  </div>
                  <span className="font-semibold text-foreground">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(subTab === "overview" ||
        subTab === "recruiter" ||
        subTab === "interviews" ||
        subTab === "offers" ||
        subTab === "detailed") && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Recruiter Performance Table */}
          {(subTab === "overview" || subTab === "recruiter" || subTab === "detailed") && (
            <div
              className={`rounded-2xl border border-border bg-card p-4 shadow-soft ${
                subTab === "overview" ? "lg:col-span-5" : "lg:col-span-12"
              }`}
            >
              <h3 className="mb-3 text-sm font-semibold text-foreground">Recruiter Performance</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3 font-semibold">Recruiter</th>
                      <th className="py-2 pr-3 text-right font-semibold">Applications</th>
                      <th className="py-2 pr-3 text-right font-semibold">Hires</th>
                      <th className="py-2 pr-3 text-right font-semibold">Time to Hire</th>
                      <th className="py-2 text-right font-semibold">Conversion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {RECRUITER_METRICS.map((r) => (
                      <tr key={r.recruiter} className="hover:bg-muted/30">
                        <td className="py-2.5 pr-3 font-medium text-foreground">{r.recruiter}</td>
                        <td className="py-2.5 pr-3 text-right text-foreground">{r.applications}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-foreground">{r.hires}</td>
                        <td className="py-2.5 pr-3 text-right text-muted-foreground">{r.timeToHireDays} days</td>
                        <td className="py-2.5 text-right font-semibold text-brand">{r.conversionPct}%</td>
                      </tr>
                    ))}
                    <tr className="bg-brand/10 font-bold text-foreground">
                      <td className="py-2.5 pr-3">Total</td>
                      <td className="py-2.5 pr-3 text-right">2,846</td>
                      <td className="py-2.5 pr-3 text-right">181</td>
                      <td className="py-2.5 pr-3 text-right">27 days</td>
                      <td className="py-2.5 text-right text-brand">6.4%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Interview Outcomes */}
          {(subTab === "overview" || subTab === "interviews" || subTab === "detailed") && (
            <div
              className={`rounded-2xl border border-border bg-card p-4 shadow-soft ${
                subTab === "overview" ? "lg:col-span-3" : "lg:col-span-6"
              }`}
            >
              <h3 className="mb-3 text-sm font-semibold text-foreground">Interview Outcomes</h3>
              <div className="flex items-center gap-4">
                <RecruitmentDonut
                  slices={interviewSlices}
                  centerValue="548"
                  centerLabel="Interviews"
                  size={122}
                />
                <div className="flex-1 space-y-2 text-xs">
                  {interviewSlices.map((s) => (
                    <div key={s.label} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: s.color }} />
                        {s.label}
                      </span>
                      <span className="font-semibold text-foreground">
                        {s.pct}% ({s.count})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Offers & Acceptance */}
          {(subTab === "overview" || subTab === "offers" || subTab === "detailed") && (
            <div
              className={`rounded-2xl border border-border bg-card p-4 shadow-soft ${
                subTab === "overview" ? "lg:col-span-4" : "lg:col-span-6"
              }`}
            >
              <h3 className="mb-3 text-sm font-semibold text-foreground">Offers & Acceptance</h3>
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="h-3.5 w-3.5 text-brand" />
                      Offers Made
                    </span>
                    <span className="text-sm font-bold text-foreground">236</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3 py-2">
                    <span className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accepted
                    </span>
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">217</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-destructive/10 px-3 py-2">
                    <span className="flex items-center gap-2 text-destructive">
                      <XCircle className="h-3.5 w-3.5" />
                      Declined
                    </span>
                    <span className="text-sm font-bold text-destructive">19</span>
                  </div>
                </div>
                <RecruitmentDonut
                  slices={acceptanceSlices}
                  centerValue="92%"
                  centerLabel="Acceptance"
                  size={122}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
