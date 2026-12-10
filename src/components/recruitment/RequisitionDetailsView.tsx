import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  MapPin,
  Users,
  Calendar,
  Plus,
  Search,
  Star,
  Clock,
  CheckCircle2,
  Link2,
  ExternalLink,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { PIPELINE_STAGES } from "./mockData";
import { CustomFieldsSection } from "./CustomFieldsSection";
import type {
  CandidateItem,
  JobRequisition,
  PipelineStage,
  RecruitmentCustomField,
  RequisitionStatus,
} from "./types";

export function RequisitionDetailsView({
  requisition,
  candidates,
  customFields,
  onBack,
  onUpdateStatus,
  onTogglePublish,
  onAddCandidate,
  onAdvanceStage,
  onSelectCandidate,
  onAddCustomField,
  onDeleteCustomField,
}: {
  requisition: JobRequisition;
  candidates: CandidateItem[];
  customFields: RecruitmentCustomField[];
  onBack: () => void;
  onUpdateStatus: (req: JobRequisition, status: RequisitionStatus) => void;
  onTogglePublish: (req: JobRequisition, isPublished: boolean) => void;
  onAddCandidate: (c: CandidateItem) => void;
  onAdvanceStage: (id: string, nextStage: PipelineStage) => void;
  onSelectCandidate: (c: CandidateItem) => void;
  onAddCustomField: (field: Omit<RecruitmentCustomField, "id">) => void;
  onDeleteCustomField: (id: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [adding, setAdding] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<CandidateItem["source"]>("LinkedIn");
  const [recruiter, setRecruiter] = useState("Sara Mohamed");
  const [yearsExp, setYearsExp] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [currentCompany, setCurrentCompany] = useState("");
  const [notes, setNotes] = useState("");
  const [customValues, setCustomValues] = useState<Record<string, any>>({});

  const reqCandidates = useMemo(
    () =>
      candidates.filter(
        (c) =>
          c.reqId === requisition.id ||
          (requisition.dbId && c.requisitionDbId === requisition.dbId),
      ),
    [candidates, requisition.id, requisition.dbId],
  );

  const filteredCandidates = useMemo(() => {
    const q = term.trim().toLowerCase();
    return reqCandidates.filter((c) => {
      if (stageFilter !== "all" && c.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.source.toLowerCase().includes(q) ||
        (c.currentCompany ?? "").toLowerCase().includes(q)
      );
    });
  }, [reqCandidates, term, stageFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    onAddCandidate({
      id: `CAN-${Math.floor(210 + Math.random() * 780)}`,
      name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      reqId: requisition.id,
      requisitionDbId: requisition.dbId,
      jobTitle: requisition.title,
      department: requisition.department,
      stage: "Sourcing",
      source,
      recruiter: recruiter.trim() || "HR Team",
      yearsExperience: Number(yearsExp) || 0,
      expectedSalaryEgp: Number(expectedSalary) || 0,
      currentCompany: currentCompany.trim() || undefined,
      customFields: customValues,
      notes: notes.trim() || undefined,
      appliedAt: new Date().toISOString().slice(0, 10),
      rating: 4.5,
    });
    setFullName("");
    setEmail("");
    setPhone("");
    setYearsExp("");
    setExpectedSalary("");
    setCurrentCompany("");
    setNotes("");
    setCustomValues({});
    setAdding(false);
    toast.success(`Added candidate to ${requisition.id}`);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Job Postings
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onTogglePublish(requisition, !(requisition.isPublished !== false))}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
              requisition.isPublished !== false
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {requisition.isPublished !== false ? "Published" : "Draft"}
          </button>
          <button
            type="button"
            onClick={() => {
              const url = `${window.location.origin}/apply/${requisition.id}`;
              navigator.clipboard?.writeText(url);
              toast.success(`Copied apply link: /apply/${requisition.id}`);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-brand hover:text-brand"
          >
            <Link2 className="h-3.5 w-3.5" />
            Copy Apply Link
          </button>
          <a
            href={`/apply/${requisition.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-brand hover:text-brand"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Posting
          </a>
          <span className="text-xs font-medium text-muted-foreground">Status:</span>
          <select
            value={requisition.status}
            onChange={(e) => onUpdateStatus(requisition, e.target.value as RequisitionStatus)}
            className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-brand outline-none focus:ring-2 focus:ring-brand/30"
          >
            {(["Approved", "Sourcing", "Interviewing", "In Progress", "Closed"] as RequisitionStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ),
            )}
          </select>
        </div>
      </div>

      {/* Requisition Header & Summary */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                {requisition.id}
              </span>
              <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                {requisition.priority} Priority
              </span>
              <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {requisition.employmentType} · {requisition.workMode}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-foreground md:text-2xl">
              {requisition.title}
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5 text-brand" />
                {requisition.department}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-brand" />
                {requisition.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-brand" />
                Opened {requisition.openedAt} ({requisition.daysOpen}d open)
              </span>
              {requisition.targetHireDate && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-brand" />
                  Target Hire: {requisition.targetHireDate}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-border bg-muted/30 px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">Openings</p>
              <p className="text-lg font-bold text-foreground">
                {requisition.hired}/{requisition.openings}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">Candidates</p>
              <p className="text-lg font-bold text-brand">{reqCandidates.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">Progress</p>
              <p className="text-lg font-bold text-foreground">{requisition.progress}%</p>
            </div>
          </div>
        </div>

        {/* Specification Details Grid */}
        <div className="mt-4 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="text-muted-foreground">Salary Range</span>
            <p className="font-semibold text-foreground">
              {requisition.salaryMax > 0
                ? `${requisition.salaryMin.toLocaleString()} – ${requisition.salaryMax.toLocaleString()} EGP`
                : "Not specified"}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Experience Level</span>
            <p className="font-semibold text-foreground">
              {requisition.experienceLevel}
              {requisition.minExperienceYears ? ` (${requisition.minExperienceYears}+ yrs)` : ""}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Schedule & Working Days</span>
            <p className="font-semibold text-foreground">
              {requisition.shiftSchedule ?? "Day Shift (9–5)"} · {requisition.workingDays ?? "Sun – Thu"}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Contract & Probation</span>
            <p className="font-semibold text-foreground">
              {requisition.contractDuration ?? "Permanent"} · {requisition.probationMonths ?? 3} mo probation
            </p>
          </div>
        </div>

        {(requisition.description || requisition.requirements || requisition.skills) && (
          <div className="mt-4 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2">
            {requisition.description && (
              <div>
                <p className="font-semibold text-muted-foreground">Job Description</p>
                <p className="mt-1 whitespace-pre-line text-foreground">{requisition.description}</p>
              </div>
            )}
            {(requisition.requirements || requisition.skills) && (
              <div>
                <p className="font-semibold text-muted-foreground">Requirements & Skills</p>
                <p className="mt-1 whitespace-pre-line text-foreground">
                  {[requisition.skills, requisition.requirements].filter(Boolean).join("\n")}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Candidates List for this Requisition */}
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Users className="h-4 w-4 text-brand" />
              Candidates for {requisition.id} ({filteredCandidates.length})
            </h3>
            <p className="text-xs text-muted-foreground">
              Review applicants, filter by pipeline stage, and move candidates forward.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search candidates..."
                className="h-9 w-56 rounded-xl border border-border bg-background pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="all">All Stages ({reqCandidates.length})</option>
              {PIPELINE_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              {adding ? "Close Form" : "Add Candidate"}
            </button>
          </div>
        </div>

        {adding && (
          <form
            onSubmit={handleAdd}
            className="space-y-3 rounded-xl border border-brand/30 bg-muted/20 p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as CandidateItem["source"])}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              >
                {["LinkedIn", "Career Site", "Job Boards", "Referrals", "Other"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                value={recruiter}
                onChange={(e) => setRecruiter(e.target.value)}
                placeholder="Recruiter"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                type="number"
                min={0}
                value={yearsExp}
                onChange={(e) => setYearsExp(e.target.value)}
                placeholder="Years Exp"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                type="number"
                min={0}
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(e.target.value)}
                placeholder="Expected Salary (EGP)"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                value={currentCompany}
                onChange={(e) => setCurrentCompany(e.target.value)}
                placeholder="Current Company"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <CustomFieldsSection
              target="candidate"
              fields={customFields}
              values={customValues}
              onChange={setCustomValues}
              onAddField={onAddCustomField}
              onDeleteField={onDeleteCustomField}
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="h-9 rounded-xl bg-gradient-brand px-5 text-xs font-semibold text-brand-foreground shadow-brand"
              >
                Save Candidate to {requisition.id}
              </button>
            </div>
          </form>
        )}

        {filteredCandidates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
            No candidates found for {requisition.id} yet. Click <strong>Add Candidate</strong> to add the first applicant.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Candidate</th>
                  <th className="px-4 py-3 font-semibold">Exp & Expected</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Recruiter</th>
                  <th className="px-4 py-3 font-semibold">Applied</th>
                  <th className="px-4 py-3 font-semibold">Rating</th>
                  <th className="px-4 py-3 font-semibold">Stage</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredCandidates.map((c) => {
                  const idx = PIPELINE_STAGES.indexOf(c.stage);
                  const nextStage =
                    idx >= 0 && idx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[idx + 1] : null;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelectCandidate(c)}
                      className="cursor-pointer transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand hover:underline">{c.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {c.email || c.phone || "—"}
                          {c.currentCompany ? ` · ${c.currentCompany}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        <p>{c.yearsExperience ? `${c.yearsExperience} yrs` : "—"}</p>
                        <p className="text-[11px]">
                          {c.expectedSalaryEgp ? `${c.expectedSalaryEgp.toLocaleString()} EGP` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{c.source}</td>
                      <td className="px-4 py-3 text-muted-foreground">{c.recruiter}</td>
                      <td className="px-4 py-3 text-muted-foreground">{c.appliedAt}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                          <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                          {c.rating.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                          {c.stage}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {nextStage ? (
                          <button
                            type="button"
                            onClick={() => {
                              onAdvanceStage(c.id, nextStage);
                              toast.success(`Moved ${c.name} to ${nextStage}`);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-brand hover:text-brand"
                          >
                            Move to {nextStage}
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
