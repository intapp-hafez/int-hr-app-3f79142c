import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Briefcase, MapPin, Clock, CheckCircle2, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppLogo } from "@/components/AppLogo";
import {
  getPublicJobPosting,
  submitPublicJobApplication,
} from "@/backend/functions/recruitment.functions";
import type { RecruitmentCustomField } from "@/components/recruitment/types";

export const Route = createFileRoute("/apply/$reqCode")({
  component: PublicJobPostingPage,
});

function PublicJobPostingPage() {
  const { reqCode } = Route.useParams();
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [currentCompany, setCurrentCompany] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");
  const [expectedSalaryEgp, setExpectedSalaryEgp] = useState("");
  const [city, setCity] = useState("Cairo");
  const [noticePeriod, setNoticePeriod] = useState("30 days");
  const [educationLevel, setEducationLevel] = useState("Bachelor's");
  const [languages, setLanguages] = useState("Arabic, English");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [customValues, setCustomValues] = useState<Record<string, any>>({});

  const postingQ = useQuery({
    queryKey: ["public-job-posting", reqCode],
    queryFn: () => getPublicJobPosting({ data: { reqCode } }),
  });

  const applyMut = useMutation({
    mutationFn: () =>
      submitPublicJobApplication({
        data: {
          reqCode,
          requisitionDbId: postingQ.data?.posting?.dbId,
          fullName,
          email,
          phone,
          currentTitle,
          currentCompany,
          yearsExperience: Number(yearsExperience) || 0,
          expectedSalaryEgp: Number(expectedSalaryEgp) || 0,
          city,
          noticePeriod,
          educationLevel,
          languages,
          linkedinUrl,
          cvUrl,
          notes,
          customFields: customValues,
        },
      }),
    onSuccess: (res) => {
      setSubmittedCode(res.candidateCode);
      toast.success("Application submitted successfully!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const posting = postingQ.data?.posting ?? null;
  const customFields: RecruitmentCustomField[] = postingQ.data?.customFields ?? [];

  if (postingQ.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          Loading job posting...
        </div>
      </div>
    );
  }

  if (!posting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <AppLogo />
        <h1 className="mt-6 text-xl font-bold text-foreground">Job Posting Not Available</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          This position ({reqCode}) is either closed or no longer accepting public applications.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <AppLogo />
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
            {posting.id}
          </span>
        </div>

        {/* Job Details Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-semibold text-brand">
              {posting.employmentType}
            </span>
            <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 font-medium text-foreground">
              {posting.workMode}
            </span>
            <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 font-medium text-muted-foreground">
              {posting.experienceLevel}
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold text-foreground md:text-3xl">
            {posting.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5 text-brand" />
              {posting.department}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              {posting.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-brand" />
              {posting.shiftSchedule ?? "Day Shift"}
            </span>
          </div>

          {(posting.description || posting.requirements || posting.skills || posting.benefits) && (
            <div className="mt-5 space-y-4 border-t border-border pt-4 text-xs leading-relaxed">
              {posting.description && (
                <div>
                  <h2 className="font-semibold text-foreground">Role Overview</h2>
                  <p className="mt-1 whitespace-pre-line text-muted-foreground">
                    {posting.description}
                  </p>
                </div>
              )}
              {(posting.requirements || posting.skills) && (
                <div>
                  <h2 className="font-semibold text-foreground">Requirements & Skills</h2>
                  <p className="mt-1 whitespace-pre-line text-muted-foreground">
                    {[posting.skills, posting.requirements].filter(Boolean).join("\n")}
                  </p>
                </div>
              )}
              {posting.benefits && (
                <div>
                  <h2 className="font-semibold text-foreground">Benefits & Perks</h2>
                  <p className="mt-1 text-muted-foreground">{posting.benefits}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Application Form or Confirmation */}
        {submittedCode ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-card p-8 text-center shadow-soft">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h2 className="mt-3 text-lg font-bold text-foreground">Application Received!</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Thank you for applying for <strong>{posting.title}</strong>. Your reference ID is{" "}
              <strong className="text-foreground">{submittedCode}</strong>. Our recruitment team will review your profile shortly.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyMut.mutate();
            }}
            className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-soft"
          >
            <div>
              <h2 className="text-base font-bold text-foreground">Apply for this Position</h2>
              <p className="text-xs text-muted-foreground">
                Fill in your details below to submit your application directly to our HR team.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address *"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number *"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City / Governorate"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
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
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                placeholder="Years of Experience"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                type="number"
                min={0}
                value={expectedSalaryEgp}
                onChange={(e) => setExpectedSalaryEgp(e.target.value)}
                placeholder="Expected Salary (EGP)"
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
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="LinkedIn URL"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
              <input
                value={cvUrl}
                onChange={(e) => setCvUrl(e.target.value)}
                placeholder="CV / Portfolio Drive Link"
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>

            {customFields.length > 0 && (
              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-xs font-semibold text-foreground">Additional Questions</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {customFields.map((f) => {
                    const val = customValues[f.id];
                    return (
                      <div key={f.id} className="space-y-1 text-xs">
                        <label className="font-medium text-foreground">
                          {f.title}
                          {f.required && <span className="ml-0.5 text-destructive">*</span>}
                        </label>
                        {f.fieldType === "yes_no" ? (
                          <div className="flex gap-1.5">
                            {["Yes", "No"].map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setCustomValues({ ...customValues, [f.id]: opt })}
                                className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold ${
                                  val === opt
                                    ? "border-brand bg-brand/10 text-brand"
                                    : "border-input bg-background text-muted-foreground"
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        ) : f.fieldType === "choose" ? (
                          <select
                            required={f.required}
                            value={val ?? ""}
                            onChange={(e) => setCustomValues({ ...customValues, [f.id]: e.target.value })}
                            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                          >
                            <option value="">Select...</option>
                            {f.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : f.fieldType === "boolean" ? (
                          <label className="flex items-center gap-2 pt-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) =>
                                setCustomValues({ ...customValues, [f.id]: e.target.checked })
                              }
                              className="h-4 w-4 accent-orange-600"
                            />
                            <span className="text-muted-foreground">{val ? "Yes" : "No"}</span>
                          </label>
                        ) : (
                          <input
                            type={f.fieldType === "number" ? "number" : f.fieldType === "date" ? "date" : "text"}
                            required={f.required}
                            value={val ?? ""}
                            onChange={(e) => setCustomValues({ ...customValues, [f.id]: e.target.value })}
                            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Cover note or why you're a great fit..."
              className="w-full rounded-xl border border-input bg-background p-3 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={applyMut.isPending}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-brand px-6 text-xs font-semibold text-brand-foreground shadow-brand hover:opacity-95 disabled:opacity-50"
              >
                {applyMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit Application
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
