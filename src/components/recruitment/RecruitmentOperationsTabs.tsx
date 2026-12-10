import { useMemo, useState } from "react";
import { Plus, Search, ArrowRight, Star, CheckCircle2, Clock, Minus, Link2, ExternalLink, Globe } from "lucide-react";
import { toast } from "sonner";
import { PIPELINE_STAGES } from "./mockData";
import { CustomFieldsSection } from "./CustomFieldsSection";
import type {
  CandidateItem,
  EmploymentType,
  InterviewItem,
  JobRequisition,
  OfferItem,
  OnboardingItem,
  PipelineStage,
  RecruitmentCustomField,
  RecruitmentLookups,
  RequisitionPriority,
  RequisitionStatus,
  WorkMode,
} from "./types";

const PRIORITY_STYLE: Record<RequisitionPriority, string> = {
  Urgent: "bg-destructive/10 text-destructive border-destructive/30",
  High: "bg-brand/10 text-brand border-brand/30",
  Medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  Low: "bg-muted text-muted-foreground border-border",
};

const EXTRA_DEPARTMENTS = [
  "Technology",
  "Engineering",
  "IT & Security",
  "Product",
  "Operations",
  "Logistics & Fleet",
  "Sales",
  "Business Development",
  "Marketing",
  "Customer Support",
  "Finance",
  "HR",
  "Administration",
  "Legal & Compliance",
  "Procurement",
  "Quality Assurance",
  "R&D",
  "Executive",
];

export function JobRequisitionsTab({
  requisitions,
  lookups,
  customFields,
  onAddRequisition,
  onUpdateStatus,
  onTogglePublish,
  onOpenDetails,
  onAddCustomField,
  onDeleteCustomField,
}: {
  requisitions: JobRequisition[];
  lookups: RecruitmentLookups;
  customFields: RecruitmentCustomField[];
  onAddRequisition: (req: JobRequisition) => void;
  onUpdateStatus: (req: JobRequisition, status: RequisitionStatus) => void;
  onTogglePublish: (req: JobRequisition, isPublished: boolean) => void;
  onOpenDetails: (req: JobRequisition) => void;
  onAddCustomField: (field: Omit<RecruitmentCustomField, "id">) => void;
  onDeleteCustomField: (id: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [dept, setDept] = useState("all");
  const [adding, setAdding] = useState(false);

  const deptOptions = useMemo(() => {
    const merged = new Set([
      ...lookups.departments,
      ...requisitions.map((r) => r.department),
      ...EXTRA_DEPARTMENTS,
    ]);
    return Array.from(merged).filter(Boolean).sort();
  }, [lookups.departments, requisitions]);

  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState(() => deptOptions[0] ?? "Technology");
  const [location, setLocation] = useState("Cairo HQ");
  const [employmentType, setEmploymentType] = useState<EmploymentType>("Full-time");
  const [workMode, setWorkMode] = useState<WorkMode>("On-site");
  const [priority, setPriority] = useState<RequisitionPriority>("Medium");
  const [experienceLevel, setExperienceLevel] = useState("Mid-Level");
  const [minExperienceYears, setMinExperienceYears] = useState("2");
  const [educationRequirement, setEducationRequirement] = useState("Bachelor's Degree");
  const [languages, setLanguages] = useState("Arabic, English");
  const [skills, setSkills] = useState("");
  const [benefits, setBenefits] = useState("Medical Insurance, Social Insurance, Transportation");
  const [shiftSchedule, setShiftSchedule] = useState("Day Shift (9–5)");
  const [workingDays, setWorkingDays] = useState("Sunday – Thursday");
  const [contractDuration, setContractDuration] = useState("Permanent");
  const [probationMonths, setProbationMonths] = useState("3");
  const [travelRequired, setTravelRequired] = useState("None");
  const [openings, setOpenings] = useState(1);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [targetHireDate, setTargetHireDate] = useState("");
  const [applicationDeadline, setApplicationDeadline] = useState("");
  const [isConfidential, setIsConfidential] = useState(false);
  const [isInternalOnly, setIsInternalOnly] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [budgetApproved, setBudgetApproved] = useState(true);
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [customValues, setCustomValues] = useState<Record<string, any>>({});

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return requisitions.filter((r) => {
      if (dept !== "all" && r.department !== dept) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.hiringManager.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        (r.skills ?? "").toLowerCase().includes(q)
      );
    });
  }, [requisitions, term, dept]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const nextNum = 1048 + requisitions.length;
    onAddRequisition({
      id: `REQ-${nextNum}`,
      title: title.trim(),
      department: department.trim() || "General",
      hiringManager: "HR Admin",
      location: location.trim() || "Cairo HQ",
      status: "Approved",
      employmentType,
      workMode,
      priority,
      experienceLevel,
      minExperienceYears: Number(minExperienceYears) || 0,
      educationRequirement,
      languages: languages.trim() || undefined,
      skills: skills.trim() || undefined,
      benefits: benefits.trim() || undefined,
      shiftSchedule,
      workingDays,
      contractDuration,
      probationMonths: Number(probationMonths) || 3,
      travelRequired,
      salaryMin: Number(salaryMin) || 0,
      salaryMax: Number(salaryMax) || 0,
      targetHireDate: targetHireDate || undefined,
      applicationDeadline: applicationDeadline || undefined,
      isConfidential,
      isInternalOnly,
      isPublished,
      budgetApproved,
      customFields: customValues,
      description: description.trim() || undefined,
      requirements: requirements.trim() || undefined,
      openings: Math.max(1, openings),
      hired: 0,
      candidates: 0,
      progress: 10,
      daysOpen: 0,
      openedAt: new Date().toISOString().slice(0, 10),
      costPerHire: 1200,
    });
    setTitle("");
    setSkills("");
    setSalaryMin("");
    setSalaryMax("");
    setTargetHireDate("");
    setApplicationDeadline("");
    setDescription("");
    setRequirements("");
    setCustomValues({});
    setOpenings(1);
    setAdding(false);
    toast.success("Job requisition created");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search requisitions, location, skills..."
              className="h-9 w-72 rounded-xl border border-border bg-card pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
          <select
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">All Departments</option>
            {deptOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {adding ? "Close Form" : "New Job Posting"}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleCreate}
          className="space-y-5 rounded-2xl border border-brand/30 bg-card p-5 shadow-soft"
        >
          <div className="border-b border-border pb-3">
            <h3 className="text-sm font-semibold text-foreground">Create Job Requisition</h3>
            <p className="text-xs text-muted-foreground">
              Complete role specification, organization structure, compensation, schedule, and approvals.
            </p>
          </div>

          {/* Section 1: Role & Organization */}
          <div>
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-brand">
              1. Role & Organization
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Job Title / Position *</span>
                <input
                  required
                  list="recruitment-position-list"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Select or type position"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
                <datalist id="recruitment-position-list">
                  {lookups.positions.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Department *</span>
                <input
                  required
                  list="recruitment-dept-list"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Select or type department"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
                <datalist id="recruitment-dept-list">
                  {deptOptions.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Work Location</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Cairo HQ, Alexandria"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>
            </div>
          </div>

          {/* Section 2: Hiring Plan, Schedule & Contract */}
          <div>
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-brand">
              2. Hiring Plan, Schedule & Contract
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Employment Type</span>
                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Work Mode</span>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Priority</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as RequisitionPriority)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Headcount / Openings</span>
                <input
                  type="number"
                  min={1}
                  value={openings}
                  onChange={(e) => setOpenings(Number(e.target.value) || 1)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Shift Schedule</span>
                <select
                  value={shiftSchedule}
                  onChange={(e) => setShiftSchedule(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option>Day Shift (9–5)</option>
                  <option>Rotational</option>
                  <option>Night Shift</option>
                  <option>Flexible</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Working Days</span>
                <select
                  value={workingDays}
                  onChange={(e) => setWorkingDays(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option>Sunday – Thursday</option>
                  <option>Monday – Friday</option>
                  <option>6 Days / Week</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Contract Duration</span>
                <select
                  value={contractDuration}
                  onChange={(e) => setContractDuration(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option>Permanent</option>
                  <option>6 Months</option>
                  <option>1 Year</option>
                  <option>2 Years</option>
                  <option>Project End</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Probation (Months)</span>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={probationMonths}
                  onChange={(e) => setProbationMonths(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Target Hire Date</span>
                <input
                  type="date"
                  value={targetHireDate}
                  onChange={(e) => setTargetHireDate(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Application Deadline</span>
                <input
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>
            </div>
          </div>

          {/* Section 3: Compensation & Qualifications */}
          <div>
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-brand">
              3. Compensation, Qualifications & Requirements
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Salary Min (EGP)</span>
                <input
                  type="number"
                  min={0}
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="e.g. 20000"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Salary Max (EGP)</span>
                <input
                  type="number"
                  min={0}
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  placeholder="e.g. 32000"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Experience Level</span>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option>Junior</option>
                  <option>Mid-Level</option>
                  <option>Senior</option>
                  <option>Lead</option>
                  <option>Manager</option>
                  <option>Director</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Min Years Experience</span>
                <input
                  type="number"
                  min={0}
                  value={minExperienceYears}
                  onChange={(e) => setMinExperienceYears(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Education Requirement</span>
                <select
                  value={educationRequirement}
                  onChange={(e) => setEducationRequirement(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option>Bachelor's Degree</option>
                  <option>Master's / MBA</option>
                  <option>Diploma / Technical</option>
                  <option>High School</option>
                  <option>Any</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Required Languages</span>
                <input
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="Arabic, English"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Travel Required</span>
                <select
                  value={travelRequired}
                  onChange={(e) => setTravelRequired(e.target.value)}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option>None</option>
                  <option>Occasional (&lt; 25%)</option>
                  <option>Frequent (25–50%)</option>
                  <option>Extensive (&gt; 50%)</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Key Skills / Certifications</span>
                <input
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. TypeScript, SQL, PMP"
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>
            </div>

            <div className="mt-3">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-muted-foreground">Benefits & Perks</span>
                <input
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="Medical Insurance, Transportation, Meal Allowance..."
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-5 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                Publish to Career Site
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={budgetApproved}
                  onChange={(e) => setBudgetApproved(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                Budget Approved
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInternalOnly}
                  onChange={(e) => setIsInternalOnly(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                Internal Posting Only
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isConfidential}
                  onChange={(e) => setIsConfidential(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                Confidential Requisition
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-muted-foreground">Job Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key responsibilities & team scope..."
                className="w-full rounded-xl border border-input bg-background p-2.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-muted-foreground">Requirements & Qualifications</span>
              <textarea
                rows={2}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Detailed requirements..."
                className="w-full rounded-xl border border-input bg-background p-2.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
            </label>
          </div>

          <CustomFieldsSection
            target="requisition"
            fields={customFields}
            values={customValues}
            onChange={setCustomValues}
            onAddField={onAddCustomField}
            onDeleteField={onDeleteCustomField}
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="h-9 rounded-xl border border-border bg-background px-4 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-xl bg-gradient-brand px-5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
            >
              Submit Requisition
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Req ID</th>
                <th className="px-4 py-3 font-semibold">Job Title & Type</th>
                <th className="px-4 py-3 font-semibold">Department / Location</th>
                <th className="px-4 py-3 font-semibold">Priority</th>
                <th className="px-4 py-3 font-semibold">Salary Range</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Job Posting</th>
                <th className="px-4 py-3 text-center font-semibold">Openings</th>
                <th className="px-4 py-3 text-center font-semibold">Candidates</th>
                <th className="px-4 py-3 font-semibold">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => onOpenDetails(r)}
                  className="cursor-pointer transition-colors hover:bg-muted/40"
                >
                  <td className="px-4 py-3 font-semibold text-brand">{r.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground hover:text-brand">{r.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {r.employmentType} · {r.workMode} · {r.experienceLevel}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{r.department}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {r.location} · {r.hiringManager}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        PRIORITY_STYLE[r.priority]
                      }`}
                    >
                      {r.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.salaryMax > 0
                      ? `${r.salaryMin.toLocaleString()}–${r.salaryMax.toLocaleString()} EGP`
                      : "—"}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={r.status}
                      onChange={(e) => onUpdateStatus(r, e.target.value as RequisitionStatus)}
                      className="h-7 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-brand outline-none focus:ring-1 focus:ring-brand"
                    >
                      {(["Approved", "Sourcing", "Interviewing", "In Progress", "Closed"] as RequisitionStatus[]).map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ),
                      )}
                    </select>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePublish(r, !(r.isPublished !== false))}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          r.isPublished !== false
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border-border bg-muted text-muted-foreground"
                        }`}
                      >
                        <Globe className="h-2.5 w-2.5" />
                        {r.isPublished !== false ? "Published" : "Draft"}
                      </button>
                      <button
                        type="button"
                        title="Copy public apply link"
                        onClick={() => {
                          const url = `${window.location.origin}/apply/${r.id}`;
                          navigator.clipboard?.writeText(url);
                          toast.success(`Copied apply link for ${r.id}`);
                        }}
                        className="grid h-6 w-6 place-items-center rounded-md border border-border bg-background text-muted-foreground hover:border-brand hover:text-brand"
                      >
                        <Link2 className="h-3 w-3" />
                      </button>
                      <a
                        href={`/apply/${r.id}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Preview public job posting"
                        className="grid h-6 w-6 place-items-center rounded-md border border-border bg-background text-muted-foreground hover:border-brand hover:text-brand"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-foreground">
                    {r.hired}/{r.openings}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-foreground">{r.candidates}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-16 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-brand"
                          style={{ width: `${r.progress}%` }}
                        />
                      </div>
                      <span className="font-semibold text-muted-foreground">{r.progress}%</span>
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

export function CandidatesTab({
  candidates,
  requisitions,
  customFields,
  onAddCandidate,
  onAdvanceStage,
  onSelectCandidate,
  onAddCustomField,
  onDeleteCustomField,
}: {
  candidates: CandidateItem[];
  requisitions: JobRequisition[];
  customFields: RecruitmentCustomField[];
  onAddCandidate: (c: CandidateItem) => void;
  onAdvanceStage: (id: string, nextStage: PipelineStage) => void;
  onSelectCandidate: (c: CandidateItem) => void;
  onAddCustomField: (field: Omit<RecruitmentCustomField, "id">) => void;
  onDeleteCustomField: (id: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [adding, setAdding] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [reqKey, setReqKey] = useState(() => requisitions[0]?.id ?? "REQ-1047");
  const [source, setSource] = useState<CandidateItem["source"]>("LinkedIn");
  const [recruiter, setRecruiter] = useState("Sara Mohamed");
  const [yearsExp, setYearsExp] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [currentCompany, setCurrentCompany] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [city, setCity] = useState("Cairo");
  const [noticePeriod, setNoticePeriod] = useState("30 days");
  const [availableFrom, setAvailableFrom] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [languages, setLanguages] = useState("Arabic, English");
  const [gender, setGender] = useState("Male");
  const [educationLevel, setEducationLevel] = useState("Bachelor's");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [customValues, setCustomValues] = useState<Record<string, any>>({});

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return candidates.filter((c) => {
      if (stageFilter !== "all" && c.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.jobTitle.toLowerCase().includes(q) ||
        c.source.toLowerCase().includes(q) ||
        (c.currentCompany ?? "").toLowerCase().includes(q)
      );
    });
  }, [candidates, term, stageFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const req = requisitions.find((r) => r.id === reqKey) ?? requisitions[0];
    onAddCandidate({
      id: `CAN-${Math.floor(210 + Math.random() * 780)}`,
      name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      reqId: req?.id ?? "REQ-1047",
      requisitionDbId: req?.dbId,
      jobTitle: req?.title ?? "General",
      department: req?.department ?? "General",
      stage: "Sourcing",
      source,
      recruiter: recruiter.trim() || "HR Team",
      yearsExperience: Number(yearsExp) || 0,
      expectedSalaryEgp: Number(expectedSalary) || 0,
      currentCompany: currentCompany.trim() || undefined,
      currentTitle: currentTitle.trim() || undefined,
      city: city.trim() || undefined,
      noticePeriod,
      availableFrom: availableFrom || undefined,
      referredBy: referredBy.trim() || undefined,
      languages: languages.trim() || undefined,
      gender,
      educationLevel,
      linkedinUrl: linkedinUrl.trim() || undefined,
      cvUrl: cvUrl.trim() || undefined,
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
    setCurrentTitle("");
    setReferredBy("");
    setLinkedinUrl("");
    setCvUrl("");
    setNotes("");
    setCustomValues({});
    setAdding(false);
    toast.success("Candidate added to pipeline");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search candidates, job title, company..."
              className="h-9 w-72 rounded-xl border border-border bg-card pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-medium outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="all">All Stages</option>
            {PIPELINE_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {adding ? "Close Form" : "Add Candidate"}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-2xl border border-brand/30 bg-card p-5 shadow-soft"
        >
          <h3 className="text-sm font-semibold text-foreground">Add New Candidate</h3>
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
              placeholder="Email Address"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <select
              value={reqKey}
              onChange={(e) => setReqKey(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            >
              {requisitions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} — {r.title}
                </option>
              ))}
            </select>
            <input
              value={currentTitle}
              onChange={(e) => setCurrentTitle(e.target.value)}
              placeholder="Current Job Title"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={currentCompany}
              onChange={(e) => setCurrentCompany(e.target.value)}
              placeholder="Current Company"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              type="number"
              min={0}
              value={yearsExp}
              onChange={(e) => setYearsExp(e.target.value)}
              placeholder="Years of Experience"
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
              value={referredBy}
              onChange={(e) => setReferredBy(e.target.value)}
              placeholder="Referred By (optional)"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={recruiter}
              onChange={(e) => setRecruiter(e.target.value)}
              placeholder="Assigned Recruiter"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City / Governorate"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <select
              value={noticePeriod}
              onChange={(e) => setNoticePeriod(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option>Immediate</option>
              <option>15 days</option>
              <option>30 days</option>
              <option>60 days</option>
              <option>90 days</option>
            </select>
            <input
              type="date"
              value={availableFrom}
              onChange={(e) => setAvailableFrom(e.target.value)}
              title="Earliest Start Date"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
            <select
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="Bachelor's">Bachelor's</option>
              <option value="Master's / MBA">Master's / MBA</option>
              <option value="Diploma / Technical">Diploma / Technical</option>
              <option value="PhD">PhD</option>
            </select>
            <input
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              placeholder="Languages"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="LinkedIn URL"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={cvUrl}
              onChange={(e) => setCvUrl(e.target.value)}
              placeholder="CV / Portfolio URL"
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Screening Notes..."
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
              Save Candidate
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">Requisition</th>
                <th className="px-4 py-3 font-semibold">Exp & Expected</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Recruiter</th>
                <th className="px-4 py-3 font-semibold">Rating</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((c) => {
                const idx = PIPELINE_STAGES.indexOf(c.stage);
                const nextStage = idx >= 0 && idx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[idx + 1] : null;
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
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{c.jobTitle}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {c.reqId} · {c.department}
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
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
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
      </div>
    </div>
  );
}

export function InterviewsTab({
  interviews,
  candidates,
  onScheduleInterview,
  onUpdateOutcome,
}: {
  interviews: InterviewItem[];
  candidates: CandidateItem[];
  onScheduleInterview: (item: InterviewItem, cand?: CandidateItem) => void;
  onUpdateOutcome: (id: string, outcome: InterviewItem["outcome"]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [candId, setCandId] = useState(() => candidates[0]?.id ?? "");
  const [round, setRound] = useState<InterviewItem["round"]>("Technical");
  const [interviewMode, setInterviewMode] = useState<NonNullable<InterviewItem["interviewMode"]>>("In-Person");
  const [interviewer, setInterviewer] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [meetingLink, setMeetingLink] = useState("");
  const [notes, setNotes] = useState("");

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === candId) ?? candidates[0];
    if (!cand || !interviewer.trim()) return;
    onScheduleInterview(
      {
        id: `INT-${Math.floor(310 + Math.random() * 680)}`,
        candidateName: cand.name,
        jobTitle: cand.jobTitle,
        department: cand.department,
        interviewer: interviewer.trim(),
        date: dateTime || new Date().toISOString().slice(0, 16).replace("T", " "),
        round,
        interviewMode,
        durationMinutes: Number(durationMinutes) || 45,
        meetingLink: meetingLink.trim() || undefined,
        notes: notes.trim() || undefined,
        outcome: "Scheduled",
      },
      cand,
    );
    setInterviewer("");
    setDateTime("");
    setMeetingLink("");
    setNotes("");
    setAdding(false);
    toast.success("Interview scheduled");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {adding ? "Close Form" : "Schedule Interview"}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleSchedule}
          className="grid gap-3 rounded-2xl border border-brand/30 bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4"
        >
          <select
            value={candId}
            onChange={(e) => setCandId(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.jobTitle})
              </option>
            ))}
          </select>
          <select
            value={round}
            onChange={(e) => setRound(e.target.value as InterviewItem["round"])}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="HR Screen">HR Screen</option>
            <option value="Technical">Technical</option>
            <option value="Final">Final</option>
          </select>
          <select
            value={interviewMode}
            onChange={(e) => setInterviewMode(e.target.value as NonNullable<InterviewItem["interviewMode"]>)}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="In-Person">In-Person</option>
            <option value="Video Call">Video Call</option>
            <option value="Phone Screen">Phone Screen</option>
          </select>
          <input
            required
            value={interviewer}
            onChange={(e) => setInterviewer(e.target.value)}
            placeholder="Interviewer Name *"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <input
            type="datetime-local"
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <input
            type="number"
            min={15}
            step={15}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder="Duration (min)"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <input
            value={meetingLink}
            onChange={(e) => setMeetingLink(e.target.value)}
            placeholder="Room / Meeting Link"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <button
            type="submit"
            className="h-9 rounded-xl bg-gradient-brand px-4 text-xs font-semibold text-brand-foreground shadow-brand"
          >
            Schedule Interview
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Round & Mode</th>
                <th className="px-4 py-3 font-semibold">Interviewer</th>
                <th className="px-4 py-3 font-semibold">Date & Time</th>
                <th className="px-4 py-3 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {interviews.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-semibold text-foreground">{item.id}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{item.candidateName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{item.jobTitle}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {item.round} · {item.interviewMode ?? "In-Person"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{item.interviewer}</td>
                  <td className="px-4 py-3 text-muted-foreground">{item.date}</td>
                  <td className="px-4 py-3">
                    <select
                      value={item.outcome}
                      onChange={(e) => {
                        const val = e.target.value as InterviewItem["outcome"];
                        onUpdateOutcome(item.id, val);
                        toast.success(`Updated interview outcome to ${val}`);
                      }}
                      className="h-7 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-1 focus:ring-brand"
                    >
                      {(["Scheduled", "Passed", "On Hold", "Rejected"] as InterviewItem["outcome"][]).map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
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

export function OffersTab({
  offers,
  candidates,
  onCreateOffer,
  onUpdateStatus,
}: {
  offers: OfferItem[];
  candidates: CandidateItem[];
  onCreateOffer: (offer: OfferItem, cand?: CandidateItem) => void;
  onUpdateStatus: (id: string, status: OfferItem["status"]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [candId, setCandId] = useState(() => candidates[0]?.id ?? "");
  const [salaryEgp, setSalaryEgp] = useState("25000");
  const [allowancesEgp, setAllowancesEgp] = useState("2500");
  const [bonusEgp, setBonusEgp] = useState("0");
  const [employmentType, setEmploymentType] = useState<EmploymentType>("Full-time");
  const [probationMonths, setProbationMonths] = useState("3");
  const [startDate, setStartDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [benefitsNotes, setBenefitsNotes] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === candId) ?? candidates[0];
    if (!cand) return;
    onCreateOffer(
      {
        id: `OFF-${Math.floor(410 + Math.random() * 580)}`,
        candidateName: cand.name,
        jobTitle: cand.jobTitle,
        department: cand.department,
        salaryEgp: Number(salaryEgp) || 0,
        allowancesEgp: Number(allowancesEgp) || 0,
        bonusEgp: Number(bonusEgp) || 0,
        employmentType,
        probationMonths: Number(probationMonths) || 3,
        startDate: startDate || undefined,
        expiryDate: expiryDate || undefined,
        benefitsNotes: benefitsNotes.trim() || undefined,
        sentAt: new Date().toISOString().slice(0, 10),
        status: "Pending",
      },
      cand,
    );
    setBenefitsNotes("");
    setAdding(false);
    toast.success("Job offer created");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {adding ? "Close Form" : "Create Offer"}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-2xl border border-brand/30 bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4"
        >
          <select
            value={candId}
            onChange={(e) => setCandId(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.jobTitle}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            required
            value={salaryEgp}
            onChange={(e) => setSalaryEgp(e.target.value)}
            placeholder="Base Salary (EGP)"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <input
            type="number"
            min={0}
            value={allowancesEgp}
            onChange={(e) => setAllowancesEgp(e.target.value)}
            placeholder="Allowances (EGP)"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <input
            type="number"
            min={0}
            value={bonusEgp}
            onChange={(e) => setBonusEgp(e.target.value)}
            placeholder="Signing Bonus (EGP)"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <select
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          >
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Internship">Internship</option>
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="Proposed Start Date"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            title="Offer Expiry Date"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <button
            type="submit"
            className="h-9 rounded-xl bg-gradient-brand px-4 text-xs font-semibold text-brand-foreground shadow-brand"
          >
            Send Offer
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Offer ID</th>
                <th className="px-4 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">Job Title</th>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 text-right font-semibold">Offered Salary</th>
                <th className="px-4 py-3 font-semibold">Sent Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {offers.map((o) => (
                <tr key={o.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-semibold text-foreground">{o.id}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{o.candidateName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.jobTitle}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.department}</td>
                  <td className="px-4 py-3 text-right font-semibold text-foreground">
                    {o.salaryEgp.toLocaleString()} EGP
                    {o.allowancesEgp ? ` (+${o.allowancesEgp.toLocaleString()})` : ""}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{o.sentAt}</td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => {
                        const val = e.target.value as OfferItem["status"];
                        onUpdateStatus(o.id, val);
                        toast.success(`Offer status updated to ${val}`);
                      }}
                      className="h-7 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-1 focus:ring-brand"
                    >
                      {(["Pending", "Accepted", "Declined"] as OfferItem["status"][]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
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

export function OnboardingTab({
  items,
  onUpdateTasks,
}: {
  items: OnboardingItem[];
  onUpdateTasks: (id: string, nextCompleted: number) => void;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map((item) => {
        const pct = Math.round((item.completedTasks / Math.max(1, item.totalTasks)) * 100);
        return (
          <div key={item.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">{item.employeeName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.jobTitle} · {item.department}
                </p>
              </div>
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                {pct}%
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-brand transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
                {item.completedTasks}/{item.totalTasks} checklist items
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Starts {item.startDate}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
              <p className="text-[11px] text-muted-foreground">
                Buddy: <strong className="text-foreground">{item.buddy}</strong>
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={item.completedTasks <= 0}
                  onClick={() => onUpdateTasks(item.id, Math.max(0, item.completedTasks - 1))}
                  className="grid h-6 w-6 place-items-center rounded-md border border-border bg-background text-muted-foreground hover:text-foreground disabled:opacity-40"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={item.completedTasks >= item.totalTasks}
                  onClick={() => onUpdateTasks(item.id, Math.min(item.totalTasks, item.completedTasks + 1))}
                  className="grid h-6 w-6 place-items-center rounded-md border border-border bg-background text-muted-foreground hover:border-brand hover:text-brand disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
