import {
  X,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Building2,
  Calendar,
  Star,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { PIPELINE_STAGES } from "./mockData";
import type {
  CandidateItem,
  InterviewItem,
  OfferItem,
  PipelineStage,
  RecruitmentCustomField,
} from "./types";

export function CandidateDetailsModal({
  candidate,
  customFields,
  interviews = [],
  offers = [],
  onClose,
  onAdvanceStage,
}: {
  candidate: CandidateItem | null;
  customFields: RecruitmentCustomField[];
  interviews?: InterviewItem[];
  offers?: OfferItem[];
  onClose: () => void;
  onAdvanceStage: (id: string, nextStage: PipelineStage) => void;
}) {
  if (!candidate) return null;

  const idx = PIPELINE_STAGES.indexOf(candidate.stage);
  const nextStage =
    idx >= 0 && idx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[idx + 1] : null;

  const candidateFields = customFields.filter((f) => f.target === "candidate");
  const candInterviews = interviews.filter(
    (i) => i.candidateName.toLowerCase() === candidate.name.toLowerCase(),
  );
  const candOffers = offers.filter(
    (o) => o.candidateName.toLowerCase() === candidate.name.toLowerCase(),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                {candidate.reqId}
              </span>
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                {candidate.stage}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                {candidate.rating.toFixed(1)}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-foreground">
              {candidate.name}
            </h2>
            <p className="text-xs text-muted-foreground">
              Applied for <strong className="text-foreground">{candidate.jobTitle}</strong> ·{" "}
              {candidate.department}
              {candidate.currentTitle ? ` · Currently ${candidate.currentTitle}` : ""}
              {candidate.currentCompany ? ` at ${candidate.currentCompany}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {nextStage ? (
              <button
                type="button"
                onClick={() => {
                  onAdvanceStage(candidate.id, nextStage);
                  toast.success(`Moved ${candidate.name} to ${nextStage}`);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95"
              >
                Move to {nextStage}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Completed
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Pipeline Stepper */}
        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {PIPELINE_STAGES.map((stage, sIdx) => {
            const reached = sIdx <= idx;
            return (
              <div
                key={stage}
                className={`rounded-lg px-2 py-1.5 text-center text-[10px] font-semibold ${
                  stage === candidate.stage
                    ? "bg-gradient-brand text-brand-foreground shadow-2xs"
                    : reached
                      ? "bg-brand/15 text-brand"
                      : "bg-muted/50 text-muted-foreground"
                }`}
              >
                {stage}
              </div>
            );
          })}
        </div>

        {/* Contact & Career Details Grid */}
        <div className="mt-5 grid gap-3 rounded-xl border border-border bg-muted/20 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-start gap-2">
            <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div>
              <p className="text-muted-foreground">Email</p>
              <p className="font-semibold text-foreground break-all">{candidate.email || "—"}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div>
              <p className="text-muted-foreground">Phone</p>
              <p className="font-semibold text-foreground">{candidate.phone || "—"}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div>
              <p className="text-muted-foreground">City / Governorate</p>
              <p className="font-semibold text-foreground">{candidate.city || "Cairo"}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div>
              <p className="text-muted-foreground">Experience & Notice</p>
              <p className="font-semibold text-foreground">
                {candidate.yearsExperience ? `${candidate.yearsExperience} yrs` : "—"} ·{" "}
                {candidate.noticePeriod ?? "30 days"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div>
              <p className="text-muted-foreground">Expected Salary</p>
              <p className="font-semibold text-foreground">
                {candidate.expectedSalaryEgp
                  ? `${candidate.expectedSalaryEgp.toLocaleString()} EGP`
                  : "Not specified"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <div>
              <p className="text-muted-foreground">Applied / Available</p>
              <p className="font-semibold text-foreground">
                {candidate.appliedAt}
                {candidate.availableFrom ? ` · Start ${candidate.availableFrom}` : ""}
              </p>
            </div>
          </div>
          <div>
            <p className="text-muted-foreground">Source & Referral</p>
            <p className="font-semibold text-foreground">
              {candidate.source}
              {candidate.referredBy ? ` (by ${candidate.referredBy})` : ""}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Assigned Recruiter</p>
            <p className="font-semibold text-foreground">{candidate.recruiter}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Education & Languages</p>
            <p className="font-semibold text-foreground">
              {candidate.educationLevel ?? "Bachelor's"} · {candidate.languages ?? "Arabic, English"}
            </p>
          </div>
        </div>

        {/* Links */}
        {(candidate.linkedinUrl || candidate.cvUrl) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {candidate.linkedinUrl && (
              <a
                href={candidate.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-brand hover:bg-muted"
              >
                LinkedIn Profile
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {candidate.cvUrl && (
              <a
                href={candidate.cvUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-brand hover:bg-muted"
              >
                <FileText className="h-3.5 w-3.5" />
                View CV / Portfolio
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Screening Notes */}
        {candidate.notes && (
          <div className="mt-4 rounded-xl border border-border bg-muted/20 p-3.5 text-xs">
            <p className="font-semibold text-muted-foreground">Screening Notes</p>
            <p className="mt-1 whitespace-pre-line text-foreground">{candidate.notes}</p>
          </div>
        )}

        {/* Custom Fields */}
        {candidateFields.length > 0 && (
          <div className="mt-4 rounded-xl border border-border bg-muted/20 p-3.5 text-xs">
            <p className="mb-2 font-semibold text-muted-foreground">Custom Fields</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {candidateFields.map((f) => {
                const val = candidate.customFields?.[f.id];
                const display =
                  val === undefined || val === null || val === ""
                    ? "—"
                    : typeof val === "boolean"
                      ? val
                        ? "True"
                        : "False"
                      : String(val);
                return (
                  <div key={f.id}>
                    <p className="text-muted-foreground">{f.title}</p>
                    <p className="font-semibold text-foreground">{display}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Related Interviews & Offers */}
        {(candInterviews.length > 0 || candOffers.length > 0) && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
            {candInterviews.length > 0 && (
              <div className="rounded-xl border border-border p-3">
                <p className="mb-2 font-semibold text-foreground">
                  Interviews ({candInterviews.length})
                </p>
                <div className="space-y-1.5">
                  {candInterviews.map((i) => (
                    <div key={i.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-2.5 py-1.5">
                      <div>
                        <p className="font-medium text-foreground">
                          {i.round} ({i.interviewMode ?? "In-Person"})
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {i.interviewer} · {i.date}
                        </p>
                      </div>
                      <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                        {i.outcome}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {candOffers.length > 0 && (
              <div className="rounded-xl border border-border p-3">
                <p className="mb-2 font-semibold text-foreground">Offers ({candOffers.length})</p>
                <div className="space-y-1.5">
                  {candOffers.map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-2.5 py-1.5">
                      <div>
                        <p className="font-medium text-foreground">
                          {o.salaryEgp.toLocaleString()} EGP
                        </p>
                        <p className="text-[11px] text-muted-foreground">Sent {o.sentAt}</p>
                      </div>
                      <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                        {o.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
