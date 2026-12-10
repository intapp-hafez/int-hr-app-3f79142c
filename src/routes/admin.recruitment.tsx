import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  CalendarCheck,
  MailCheck,
  Rocket,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import {
  getRecruitmentSuiteData,
  createJobRequisition,
  updateRequisitionStatus,
  toggleRequisitionPublished,
  createCandidate,
  advanceCandidateStage,
  scheduleInterview,
  updateInterviewOutcome,
  createOffer,
  updateOfferStatus,
  updateOnboardingTasks,
  createCustomField,
  deleteCustomField,
} from "@/backend/functions/recruitment.functions";
import {
  INITIAL_CANDIDATES,
  INITIAL_INTERVIEWS,
  INITIAL_OFFERS,
  INITIAL_ONBOARDING,
  INITIAL_REQUISITIONS,
} from "@/components/recruitment/mockData";
import type {
  CandidateItem,
  InterviewItem,
  JobRequisition,
  OfferItem,
  OnboardingItem,
  PipelineStage,
  RecruitmentCustomField,
  RecruitmentLookups,
  RequisitionStatus,
} from "@/components/recruitment/types";
import { RecruitmentDashboardTab } from "@/components/recruitment/RecruitmentDashboardTab";
import { RecruitmentReportsTab } from "@/components/recruitment/RecruitmentReportsTab";
import { RequisitionDetailsView } from "@/components/recruitment/RequisitionDetailsView";
import { CandidateDetailsModal } from "@/components/recruitment/CandidateDetailsModal";
import {
  CandidatesTab,
  InterviewsTab,
  JobRequisitionsTab,
  OffersTab,
  OnboardingTab,
} from "@/components/recruitment/RecruitmentOperationsTabs";

export const Route = createFileRoute("/admin/recruitment")({
  component: AdminRecruitmentPage,
});

type TabId =
  | "dashboard"
  | "requisitions"
  | "req-details"
  | "candidates"
  | "interviews"
  | "offers"
  | "onboarding"
  | "reports";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY_LOOKUPS: RecruitmentLookups = { departments: [], positions: [], managers: [] };

function AdminRecruitmentPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [selectedReqId, setSelectedReqId] = useState<string>("");
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [localReqs, setLocalReqs] = useState<JobRequisition[] | null>(null);
  const [localCands, setLocalCands] = useState<CandidateItem[] | null>(null);
  const [localInts, setLocalInts] = useState<InterviewItem[] | null>(null);
  const [localOffers, setLocalOffers] = useState<OfferItem[] | null>(null);
  const [localOnb, setLocalOnb] = useState<OnboardingItem[] | null>(null);
  const [localCustomFields, setLocalCustomFields] = useState<RecruitmentCustomField[] | null>(null);

  const suiteQ = useQuery({
    queryKey: ["recruitment-suite"],
    queryFn: () => getRecruitmentSuiteData(),
  });

  const migrationReady = suiteQ.data?.migrationReady ?? false;
  const lookups = suiteQ.data?.lookups ?? EMPTY_LOOKUPS;
  const customFields = localCustomFields ?? suiteQ.data?.customFields ?? [];
  const requisitions = localReqs ?? suiteQ.data?.requisitions ?? INITIAL_REQUISITIONS;
  const candidates = localCands ?? suiteQ.data?.candidates ?? INITIAL_CANDIDATES;
  const interviews = localInts ?? suiteQ.data?.interviews ?? INITIAL_INTERVIEWS;
  const offers = localOffers ?? suiteQ.data?.offers ?? INITIAL_OFFERS;
  const onboarding = localOnb ?? suiteQ.data?.onboarding ?? INITIAL_ONBOARDING;

  const invalidate = () => qc.invalidateQueries({ queryKey: ["recruitment-suite"] });

  const createReqMut = useMutation({
    mutationFn: (req: JobRequisition) =>
      createJobRequisition({
        data: {
          title: req.title,
          department: req.department,
          sectionName: req.sectionName,
          costCenter: req.costCenter,
          hiringReason: req.hiringReason,
          replacingEmployee: req.replacingEmployee,
          recruiterName: req.recruiterName,
          reportingTo: req.reportingTo,
          hiringManager: req.hiringManager,
          openings: req.openings,
          location: req.location,
          employmentType: req.employmentType,
          workMode: req.workMode,
          priority: req.priority,
          experienceLevel: req.experienceLevel,
          minExperienceYears: req.minExperienceYears,
          educationRequirement: req.educationRequirement,
          languages: req.languages,
          skills: req.skills,
          benefits: req.benefits,
          shiftSchedule: req.shiftSchedule,
          workingDays: req.workingDays,
          contractDuration: req.contractDuration,
          probationMonths: req.probationMonths,
          travelRequired: req.travelRequired,
          salaryMin: req.salaryMin,
          salaryMax: req.salaryMax,
          targetHireDate: req.targetHireDate,
          applicationDeadline: req.applicationDeadline,
          isConfidential: req.isConfidential,
          isInternalOnly: req.isInternalOnly,
          isPublished: req.isPublished,
          budgetApproved: req.budgetApproved,
          approvalNotes: req.approvalNotes,
          customFields: req.customFields,
          description: req.description,
          requirements: req.requirements,
        },
      }),
    onSuccess: () => {
      invalidate();
      setLocalReqs(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reqStatusMut = useMutation({
    mutationFn: (vars: { dbId: string; status: RequisitionStatus }) =>
      updateRequisitionStatus({ data: vars }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const reqPublishMut = useMutation({
    mutationFn: (vars: { dbId: string; isPublished: boolean }) =>
      toggleRequisitionPublished({ data: vars }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const createCandMut = useMutation({
    mutationFn: (c: CandidateItem) =>
      createCandidate({
        data: {
          requisitionDbId: c.requisitionDbId!,
          fullName: c.name,
          email: c.email,
          phone: c.phone,
          source: c.source,
          recruiterName: c.recruiter,
          expectedSalaryEgp: c.expectedSalaryEgp,
          yearsExperience: c.yearsExperience,
          currentCompany: c.currentCompany,
          currentTitle: c.currentTitle,
          city: c.city,
          noticePeriod: c.noticePeriod,
          availableFrom: c.availableFrom,
          referredBy: c.referredBy,
          languages: c.languages,
          gender: c.gender,
          educationLevel: c.educationLevel,
          linkedinUrl: c.linkedinUrl,
          cvUrl: c.cvUrl,
          customFields: c.customFields,
          notes: c.notes,
        },
      }),
    onSuccess: () => {
      invalidate();
      setLocalCands(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const advanceStageMut = useMutation({
    mutationFn: (vars: { id: string; nextStage: PipelineStage }) =>
      advanceCandidateStage({ data: vars }),
    onSuccess: () => {
      invalidate();
      setLocalCands(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const scheduleIntMut = useMutation({
    mutationFn: (vars: { item: InterviewItem; cand: CandidateItem }) =>
      scheduleInterview({
        data: {
          candidateId: vars.cand.id,
          requisitionDbId: vars.cand.requisitionDbId!,
          interviewer: vars.item.interviewer,
          scheduledAt: new Date(vars.item.date).toISOString(),
          round: vars.item.round,
          interviewMode: vars.item.interviewMode,
          meetingLink: vars.item.meetingLink,
          durationMinutes: vars.item.durationMinutes,
          notes: vars.item.notes,
        },
      }),
    onSuccess: () => {
      invalidate();
      setLocalInts(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const intOutcomeMut = useMutation({
    mutationFn: (vars: { id: string; outcome: InterviewItem["outcome"] }) =>
      updateInterviewOutcome({ data: vars }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const createOfferMut = useMutation({
    mutationFn: (vars: { offer: OfferItem; cand: CandidateItem }) =>
      createOffer({
        data: {
          candidateId: vars.cand.id,
          requisitionDbId: vars.cand.requisitionDbId!,
          salaryEgp: vars.offer.salaryEgp,
          allowancesEgp: vars.offer.allowancesEgp,
          bonusEgp: vars.offer.bonusEgp,
          employmentType: vars.offer.employmentType,
          probationMonths: vars.offer.probationMonths,
          startDate: vars.offer.startDate,
          expiryDate: vars.offer.expiryDate,
          benefitsNotes: vars.offer.benefitsNotes,
          sentAt: vars.offer.sentAt,
        },
      }),
    onSuccess: () => {
      invalidate();
      setLocalOffers(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const offerStatusMut = useMutation({
    mutationFn: (vars: { id: string; status: OfferItem["status"] }) =>
      updateOfferStatus({ data: vars }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const onbTasksMut = useMutation({
    mutationFn: (vars: { id: string; completedTasks: number }) =>
      updateOnboardingTasks({ data: vars }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const addCustomFieldMut = useMutation({
    mutationFn: (field: Omit<RecruitmentCustomField, "id">) =>
      createCustomField({ data: field }),
    onSuccess: () => {
      invalidate();
      setLocalCustomFields(null);
      toast.success("Custom field saved to database");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delCustomFieldMut = useMutation({
    mutationFn: (id: string) => deleteCustomField({ data: { id } }),
    onSuccess: () => {
      invalidate();
      setLocalCustomFields(null);
      toast.success("Custom field deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleAddCustomField = (field: Omit<RecruitmentCustomField, "id">) => {
    if (migrationReady) addCustomFieldMut.mutate(field);
    else {
      setLocalCustomFields([...customFields, { ...field, id: `cf-${Date.now()}` }]);
      toast.success("Custom field added");
    }
  };

  const handleDeleteCustomField = (id: string) => {
    if (migrationReady && UUID_RE.test(id)) delCustomFieldMut.mutate(id);
    else setLocalCustomFields(customFields.filter((f) => f.id !== id));
  };

  const handleAddRequisition = (req: JobRequisition) => {
    if (migrationReady) createReqMut.mutate(req);
    else setLocalReqs([req, ...requisitions]);
  };

  const handleUpdateReqStatus = (req: JobRequisition, status: RequisitionStatus) => {
    if (migrationReady && req.dbId && UUID_RE.test(req.dbId)) {
      reqStatusMut.mutate({ dbId: req.dbId, status });
    } else {
      setLocalReqs(requisitions.map((r) => (r.id === req.id ? { ...r, status } : r)));
    }
  };

  const handleTogglePublish = (req: JobRequisition, isPublished: boolean) => {
    if (migrationReady && req.dbId && UUID_RE.test(req.dbId)) {
      reqPublishMut.mutate({ dbId: req.dbId, isPublished });
    } else {
      setLocalReqs(requisitions.map((r) => (r.id === req.id ? { ...r, isPublished } : r)));
    }
    toast.success(isPublished ? `${req.id} published to Career Site` : `${req.id} set to Draft`);
  };

  const handleAddCandidate = (c: CandidateItem) => {
    if (migrationReady && c.requisitionDbId && UUID_RE.test(c.requisitionDbId)) {
      createCandMut.mutate(c);
    } else {
      setLocalCands([c, ...candidates]);
    }
  };

  const handleAdvanceCandidateStage = (id: string, nextStage: PipelineStage) => {
    if (migrationReady && UUID_RE.test(id)) advanceStageMut.mutate({ id, nextStage });
    else setLocalCands(candidates.map((c) => (c.id === id ? { ...c, stage: nextStage } : c)));
  };

  const handleScheduleInterview = (item: InterviewItem, cand?: CandidateItem) => {
    if (migrationReady && cand && UUID_RE.test(cand.id) && cand.requisitionDbId) {
      scheduleIntMut.mutate({ item, cand });
    } else {
      setLocalInts([item, ...interviews]);
    }
  };

  const handleUpdateInterviewOutcome = (id: string, outcome: InterviewItem["outcome"]) => {
    if (migrationReady && UUID_RE.test(id)) intOutcomeMut.mutate({ id, outcome });
    else setLocalInts(interviews.map((i) => (i.id === id ? { ...i, outcome } : i)));
  };

  const handleCreateOffer = (offer: OfferItem, cand?: CandidateItem) => {
    if (migrationReady && cand && UUID_RE.test(cand.id) && cand.requisitionDbId) {
      createOfferMut.mutate({ offer, cand });
    } else {
      setLocalOffers([offer, ...offers]);
    }
  };

  const handleUpdateOfferStatus = (id: string, status: OfferItem["status"]) => {
    if (migrationReady && UUID_RE.test(id)) offerStatusMut.mutate({ id, status });
    else setLocalOffers(offers.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  const handleUpdateOnboardingTasks = (id: string, completedTasks: number) => {
    if (migrationReady && UUID_RE.test(id)) onbTasksMut.mutate({ id, completedTasks });
    else setLocalOnb(onboarding.map((o) => (o.id === id ? { ...o, completedTasks } : o)));
  };

  const openReqDetails = (req: JobRequisition) => {
    setSelectedReqId(req.id);
    setActiveTab("req-details");
  };

  const selectedReq =
    requisitions.find((r) => r.id === selectedReqId) ?? requisitions[0];
  const selectedCandidate =
    candidates.find((c) => c.id === selectedCandidateId) ?? null;

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "requisitions", label: "Job Postings", icon: <Briefcase className="w-4 h-4" /> },
    { id: "candidates", label: "Candidates", icon: <Users className="w-4 h-4" /> },
    { id: "interviews", label: "Interviews", icon: <CalendarCheck className="w-4 h-4" /> },
    { id: "offers", label: "Offers", icon: <MailCheck className="w-4 h-4" /> },
    { id: "onboarding", label: "Onboarding", icon: <Rocket className="w-4 h-4" /> },
    { id: "reports", label: "Reports & Analytics", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand">
              Talent Acquisition
            </span>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Recruitment Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              End-to-end hiring pipeline, requisitions, candidate tracking, and recruitment analytics.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-soft">
          {tabs.map((tab) => {
            const active =
              activeTab === tab.id || (activeTab === "req-details" && tab.id === "requisitions");
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-gradient-brand text-brand-foreground shadow-brand"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === "dashboard" && (
        <RecruitmentDashboardTab
          requisitions={requisitions}
          candidates={candidates}
          interviews={interviews}
          offers={offers}
          onViewAllRequisitions={() => setActiveTab("requisitions")}
          onOpenRequisition={openReqDetails}
        />
      )}
      {activeTab === "requisitions" && (
        <JobRequisitionsTab
          requisitions={requisitions}
          lookups={lookups}
          customFields={customFields}
          onAddRequisition={handleAddRequisition}
          onUpdateStatus={handleUpdateReqStatus}
          onTogglePublish={handleTogglePublish}
          onOpenDetails={openReqDetails}
          onAddCustomField={handleAddCustomField}
          onDeleteCustomField={handleDeleteCustomField}
        />
      )}
      {activeTab === "req-details" && selectedReq && (
        <RequisitionDetailsView
          requisition={selectedReq}
          candidates={candidates}
          customFields={customFields}
          onBack={() => setActiveTab("requisitions")}
          onUpdateStatus={handleUpdateReqStatus}
          onTogglePublish={handleTogglePublish}
          onAddCandidate={handleAddCandidate}
          onAdvanceStage={handleAdvanceCandidateStage}
          onSelectCandidate={(c) => setSelectedCandidateId(c.id)}
          onAddCustomField={handleAddCustomField}
          onDeleteCustomField={handleDeleteCustomField}
        />
      )}
      {activeTab === "candidates" && (
        <CandidatesTab
          candidates={candidates}
          requisitions={requisitions}
          customFields={customFields}
          onAddCandidate={handleAddCandidate}
          onAdvanceStage={handleAdvanceCandidateStage}
          onSelectCandidate={(c) => setSelectedCandidateId(c.id)}
          onAddCustomField={handleAddCustomField}
          onDeleteCustomField={handleDeleteCustomField}
        />
      )}
      {activeTab === "interviews" && (
        <InterviewsTab
          interviews={interviews}
          candidates={candidates}
          onScheduleInterview={handleScheduleInterview}
          onUpdateOutcome={handleUpdateInterviewOutcome}
        />
      )}
      {activeTab === "offers" && (
        <OffersTab
          offers={offers}
          candidates={candidates}
          onCreateOffer={handleCreateOffer}
          onUpdateStatus={handleUpdateOfferStatus}
        />
      )}
      {activeTab === "onboarding" && (
        <OnboardingTab items={onboarding} onUpdateTasks={handleUpdateOnboardingTasks} />
      )}
      {activeTab === "reports" && <RecruitmentReportsTab requisitions={requisitions} />}

      <CandidateDetailsModal
        candidate={selectedCandidate}
        customFields={customFields}
        interviews={interviews}
        offers={offers}
        onClose={() => setSelectedCandidateId(null)}
        onAdvanceStage={handleAdvanceCandidateStage}
      />
    </div>
  );
}
