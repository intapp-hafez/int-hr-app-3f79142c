import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { requireAdminAccess } from "@/integrations/supabase/admin-auth-middleware";
import {
  INITIAL_CANDIDATES,
  INITIAL_INTERVIEWS,
  INITIAL_OFFERS,
  INITIAL_ONBOARDING,
  INITIAL_REQUISITIONS,
} from "@/components/recruitment/mockData";
import type {
  CandidateItem,
  CustomFieldTarget,
  CustomFieldType,
  EmploymentType,
  InterviewItem,
  JobRequisition,
  OfferItem,
  OnboardingItem,
  PipelineStage,
  RecruitmentCustomField,
  RecruitmentLookups,
  RequisitionPriority,
  WorkMode,
} from "@/components/recruitment/types";

const StageEnum = z.enum([
  "Requisition",
  "Approval",
  "Sourcing",
  "Screening",
  "Interview",
  "Offer",
  "Hiring",
  "Onboarding",
]);

const StatusEnum = z.enum([
  "In Progress",
  "Interviewing",
  "Sourcing",
  "Approved",
  "Closed",
]);

function isMissingRelation(err: any): boolean {
  const msg = String(err?.message ?? err ?? "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("schema cache");
}

function daysBetween(isoDate?: string | null): number {
  if (!isoDate) return 0;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000));
}

export const getRecruitmentSuiteData = createServerFn({ method: "GET" }).handler(async () => {
  const { admin } = await requireAdminAccess();

  const [reqsRes, candsRes, intsRes, offersRes, onbRes, deptsRes, posRes, profRes, customFieldsRes] =
    await Promise.all([
      admin.from("job_requisitions").select("*").order("opened_at", { ascending: false }),
      admin.from("recruitment_candidates").select("*").order("applied_at", { ascending: false }),
      admin.from("recruitment_interviews").select("*").order("scheduled_at", { ascending: false }),
      admin.from("recruitment_offers").select("*").order("sent_at", { ascending: false }),
      admin.from("recruitment_onboarding").select("*").order("start_date", { ascending: true }),
      admin.from("departments").select("name_en").order("name_en"),
      admin.from("positions").select("name_en, active").order("name_en"),
      admin.from("profiles").select("full_name, active").order("full_name").limit(100),
      admin
        .from("recruitment_custom_fields")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  const customFields: RecruitmentCustomField[] = (customFieldsRes.data ?? []).map((f: any) => ({
    id: f.id,
    target: (f.target ?? "requisition") as CustomFieldTarget,
    title: f.title,
    fieldType: f.field_type as CustomFieldType,
    options: Array.isArray(f.options) ? f.options : [],
    required: Boolean(f.required),
  }));

  const lookups: RecruitmentLookups = {
    departments: (deptsRes.data ?? []).map((d: any) => String(d.name_en)).filter(Boolean),
    positions: (posRes.data ?? [])
      .filter((p: any) => p.active !== false)
      .map((p: any) => String(p.name_en))
      .filter(Boolean),
    managers: (profRes.data ?? [])
      .filter((p: any) => p.active !== false && p.full_name)
      .map((p: any) => String(p.full_name)),
  };

  if (reqsRes.error && isMissingRelation(reqsRes.error)) {
    return {
      migrationReady: false,
      hasLiveRows: false,
      lookups,
      customFields,
      requisitions: INITIAL_REQUISITIONS,
      candidates: INITIAL_CANDIDATES,
      interviews: INITIAL_INTERVIEWS,
      offers: INITIAL_OFFERS,
      onboarding: INITIAL_ONBOARDING,
    };
  }

  const reqRows = reqsRes.data ?? [];
  const candRows = candsRes.data ?? [];
  const intRows = intsRes.data ?? [];
  const offerRows = offersRes.data ?? [];
  const onbRows = onbRes.data ?? [];

  const hasLiveRows = reqRows.length > 0 || candRows.length > 0;
  if (!hasLiveRows) {
    return {
      migrationReady: true,
      hasLiveRows: false,
      lookups,
      customFields,
      requisitions: INITIAL_REQUISITIONS,
      candidates: INITIAL_CANDIDATES,
      interviews: INITIAL_INTERVIEWS,
      offers: INITIAL_OFFERS,
      onboarding: INITIAL_ONBOARDING,
    };
  }

  const reqMap = new Map<string, any>(reqRows.map((r: any) => [r.id, r]));
  const candMap = new Map<string, any>(candRows.map((c: any) => [c.id, c]));

  const candCountsByReq = new Map<string, number>();
  for (const c of candRows) {
    candCountsByReq.set(c.requisition_id, (candCountsByReq.get(c.requisition_id) ?? 0) + 1);
  }

  const requisitions: JobRequisition[] = reqRows.map((r: any) => ({
    id: r.req_code || r.id,
    dbId: r.id,
    title: r.title,
    department: r.department_name,
    sectionName: r.section_name ?? undefined,
    costCenter: r.cost_center ?? undefined,
    hiringReason: r.hiring_reason ?? "New Headcount",
    replacingEmployee: r.replacing_employee ?? undefined,
    recruiterName: r.recruiter_name ?? undefined,
    reportingTo: r.reporting_to ?? undefined,
    hiringManager: r.hiring_manager,
    location: r.location,
    status: r.status,
    employmentType: (r.employment_type ?? "Full-time") as EmploymentType,
    workMode: (r.work_mode ?? "On-site") as WorkMode,
    priority: (r.priority ?? "Medium") as RequisitionPriority,
    experienceLevel: r.experience_level ?? "Mid-Level",
    minExperienceYears: Number(r.min_experience_years ?? 0),
    educationRequirement: r.education_requirement ?? undefined,
    languages: r.languages ?? undefined,
    skills: r.skills ?? undefined,
    benefits: r.benefits ?? undefined,
    shiftSchedule: r.shift_schedule ?? undefined,
    workingDays: r.working_days ?? undefined,
    contractDuration: r.contract_duration ?? undefined,
    probationMonths: Number(r.probation_months ?? 3),
    travelRequired: r.travel_required ?? undefined,
    salaryMin: Number(r.salary_min ?? 0),
    salaryMax: Number(r.salary_max ?? 0),
    targetHireDate: r.target_hire_date ?? undefined,
    applicationDeadline: r.application_deadline ?? undefined,
    isConfidential: Boolean(r.is_confidential),
    isInternalOnly: Boolean(r.is_internal_only),
    isPublished: r.is_published !== false,
    publishedChannels: Array.isArray(r.published_channels) ? r.published_channels : ["Career Site"],
    budgetApproved: r.budget_approved !== false,
    approvalNotes: r.approval_notes ?? undefined,
    customFields: r.custom_fields ?? {},
    description: r.description ?? undefined,
    requirements: r.requirements ?? undefined,
    openings: Number(r.openings ?? 1),
    hired: Number(r.hired_count ?? 0),
    candidates: candCountsByReq.get(r.id) ?? 0,
    progress: Number(r.progress ?? 10),
    daysOpen: daysBetween(r.opened_at),
    openedAt: r.opened_at,
    costPerHire: Number(r.cost_per_hire ?? 1200),
  }));

  const candidates: CandidateItem[] = candRows.map((c: any) => {
    const req = reqMap.get(c.requisition_id);
    return {
      id: c.id,
      name: c.full_name,
      email: c.email,
      phone: c.phone,
      reqId: req?.req_code ?? c.requisition_id,
      requisitionDbId: c.requisition_id,
      jobTitle: req?.title ?? "General",
      department: req?.department_name ?? "General",
      stage: c.stage as PipelineStage,
      source: c.source,
      recruiter: c.recruiter_name,
      expectedSalaryEgp: Number(c.expected_salary_egp ?? 0),
      yearsExperience: Number(c.years_experience ?? 0),
      currentCompany: c.current_company ?? undefined,
      currentTitle: c.current_title ?? undefined,
      city: c.city ?? undefined,
      noticePeriod: c.notice_period ?? undefined,
      availableFrom: c.available_from ?? undefined,
      referredBy: c.referred_by ?? undefined,
      languages: c.languages ?? undefined,
      gender: c.gender ?? undefined,
      ageGroup: c.age_group ?? undefined,
      educationLevel: c.education_level ?? undefined,
      linkedinUrl: c.linkedin_url ?? undefined,
      cvUrl: c.cv_url ?? undefined,
      customFields: c.custom_fields ?? {},
      notes: c.notes ?? undefined,
      appliedAt: c.applied_at,
      rating: Number(c.rating ?? 4.5),
    };
  });

  const interviews: InterviewItem[] = intRows.map((i: any) => {
    const cand = candMap.get(i.candidate_id);
    const req = reqMap.get(i.requisition_id);
    return {
      id: i.id,
      candidateName: cand?.full_name ?? "Candidate",
      jobTitle: req?.title ?? "General",
      department: req?.department_name ?? "General",
      interviewer: i.interviewer,
      date: new Date(i.scheduled_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      round: i.round,
      interviewMode: i.interview_mode ?? "In-Person",
      meetingLink: i.meeting_link ?? undefined,
      durationMinutes: Number(i.duration_minutes ?? 45),
      score: i.score != null ? Number(i.score) : undefined,
      notes: i.notes ?? undefined,
      outcome: i.outcome,
    };
  });

  const offers: OfferItem[] = offerRows.map((o: any) => {
    const cand = candMap.get(o.candidate_id);
    const req = reqMap.get(o.requisition_id);
    return {
      id: o.id,
      candidateName: cand?.full_name ?? "Candidate",
      jobTitle: req?.title ?? "General",
      department: req?.department_name ?? "General",
      salaryEgp: Number(o.salary_egp ?? 0),
      allowancesEgp: Number(o.allowances_egp ?? 0),
      bonusEgp: Number(o.bonus_egp ?? 0),
      employmentType: o.employment_type ?? "Full-time",
      probationMonths: Number(o.probation_months ?? 3),
      startDate: o.start_date ?? undefined,
      expiryDate: o.expiry_date ?? undefined,
      benefitsNotes: o.benefits_notes ?? undefined,
      sentAt: o.sent_at,
      status: o.status,
    };
  });

  const onboarding: OnboardingItem[] = onbRows.map((o: any) => ({
    id: o.id,
    employeeName: o.employee_name,
    jobTitle: o.job_title,
    department: o.department_name,
    startDate: o.start_date,
    completedTasks: Number(o.completed_tasks ?? 0),
    totalTasks: Number(o.total_tasks ?? 8),
    buddy: o.buddy,
  }));

  return {
    migrationReady: true,
    hasLiveRows: true,
    lookups,
    customFields,
    requisitions,
    candidates,
    interviews,
    offers,
    onboarding,
  };
});

export const createJobRequisition = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      title: z.string().min(2),
      department: z.string().min(1),
      sectionName: z.string().optional(),
      costCenter: z.string().optional(),
      hiringReason: z.string().optional(),
      replacingEmployee: z.string().optional(),
      recruiterName: z.string().optional(),
      reportingTo: z.string().optional(),
      hiringManager: z.string().min(1),
      openings: z.number().int().min(1),
      location: z.string().optional(),
      employmentType: z.enum(["Full-time", "Part-time", "Contract", "Internship"]).optional(),
      workMode: z.enum(["On-site", "Hybrid", "Remote"]).optional(),
      priority: z.enum(["Low", "Medium", "High", "Urgent"]).optional(),
      experienceLevel: z.string().optional(),
      minExperienceYears: z.number().int().min(0).optional(),
      educationRequirement: z.string().optional(),
      languages: z.string().optional(),
      skills: z.string().optional(),
      benefits: z.string().optional(),
      shiftSchedule: z.string().optional(),
      workingDays: z.string().optional(),
      contractDuration: z.string().optional(),
      probationMonths: z.number().int().min(0).optional(),
      travelRequired: z.string().optional(),
      salaryMin: z.number().min(0).optional(),
      salaryMax: z.number().min(0).optional(),
      targetHireDate: z.string().optional(),
      applicationDeadline: z.string().optional(),
      isConfidential: z.boolean().optional(),
      isInternalOnly: z.boolean().optional(),
      isPublished: z.boolean().optional(),
      publishedChannels: z.array(z.string()).optional(),
      budgetApproved: z.boolean().optional(),
      approvalNotes: z.string().optional(),
      customFields: z.record(z.string(), z.any()).optional(),
      description: z.string().optional(),
      requirements: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { admin, userId } = await requireAdminAccess();
    const reqCode = `REQ-${Math.floor(1050 + Math.random() * 8900)}`;

    const { error } = await admin.from("job_requisitions").insert({
      req_code: reqCode,
      title: data.title.trim(),
      department_name: data.department.trim(),
      section_name: data.sectionName?.trim() || null,
      cost_center: data.costCenter?.trim() || null,
      hiring_reason: data.hiringReason?.trim() || "New Headcount",
      replacing_employee: data.replacingEmployee?.trim() || null,
      recruiter_name: data.recruiterName?.trim() || "HR Team",
      reporting_to: data.reportingTo?.trim() || null,
      hiring_manager: data.hiringManager.trim(),
      location: data.location?.trim() || "Cairo HQ",
      employment_type: data.employmentType ?? "Full-time",
      work_mode: data.workMode ?? "On-site",
      priority: data.priority ?? "Medium",
      experience_level: data.experienceLevel?.trim() || "Mid-Level",
      min_experience_years: data.minExperienceYears ?? 0,
      education_requirement: data.educationRequirement?.trim() || null,
      languages: data.languages?.trim() || null,
      skills: data.skills?.trim() || null,
      benefits: data.benefits?.trim() || null,
      shift_schedule: data.shiftSchedule?.trim() || null,
      working_days: data.workingDays?.trim() || null,
      contract_duration: data.contractDuration?.trim() || null,
      probation_months: data.probationMonths ?? 3,
      travel_required: data.travelRequired?.trim() || null,
      salary_min: data.salaryMin ?? 0,
      salary_max: data.salaryMax ?? 0,
      target_hire_date: data.targetHireDate || null,
      application_deadline: data.applicationDeadline || null,
      is_confidential: data.isConfidential ?? false,
      is_internal_only: data.isInternalOnly ?? false,
      is_published: data.isPublished ?? true,
      published_channels: data.publishedChannels ?? ["Career Site"],
      budget_approved: data.budgetApproved ?? true,
      approval_notes: data.approvalNotes?.trim() || null,
      custom_fields: data.customFields ?? {},
      description: data.description?.trim() || null,
      requirements: data.requirements?.trim() || null,
      status: "Approved",
      openings: data.openings,
      progress: 10,
      created_by: userId,
    });

    if (error) throw new Error(error.message);
    return { reqCode };
  });

export const updateRequisitionStatus = createServerFn({ method: "POST" })
  .inputValidator(z.object({ dbId: z.string().uuid(), status: StatusEnum }))
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const { error } = await admin
      .from("job_requisitions")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.dbId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createCandidate = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      requisitionDbId: z.string().uuid(),
      fullName: z.string().min(2),
      email: z.string().optional(),
      phone: z.string().optional(),
      source: z.enum(["Career Site", "LinkedIn", "Job Boards", "Referrals", "Other"]),
      recruiterName: z.string().min(1),
      expectedSalaryEgp: z.number().min(0).optional(),
      yearsExperience: z.number().min(0).optional(),
      currentCompany: z.string().optional(),
      currentTitle: z.string().optional(),
      city: z.string().optional(),
      noticePeriod: z.string().optional(),
      availableFrom: z.string().optional(),
      referredBy: z.string().optional(),
      languages: z.string().optional(),
      gender: z.string().optional(),
      ageGroup: z.string().optional(),
      educationLevel: z.string().optional(),
      linkedinUrl: z.string().optional(),
      cvUrl: z.string().optional(),
      customFields: z.record(z.string(), z.any()).optional(),
      notes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const candidateCode = `CAN-${Math.floor(210 + Math.random() * 780)}`;
    const { error } = await admin.from("recruitment_candidates").insert({
      candidate_code: candidateCode,
      requisition_id: data.requisitionDbId,
      full_name: data.fullName.trim(),
      email: data.email?.trim() ?? "",
      phone: data.phone?.trim() ?? "",
      stage: "Sourcing",
      source: data.source,
      recruiter_name: data.recruiterName.trim(),
      expected_salary_egp: data.expectedSalaryEgp ?? 0,
      years_experience: data.yearsExperience ?? 0,
      current_company: data.currentCompany?.trim() || null,
      current_title: data.currentTitle?.trim() || null,
      city: data.city?.trim() || null,
      notice_period: data.noticePeriod?.trim() || null,
      available_from: data.availableFrom || null,
      referred_by: data.referredBy?.trim() || null,
      languages: data.languages?.trim() || null,
      gender: data.gender || "Male",
      age_group: data.ageGroup || "28–35 yrs",
      education_level: data.educationLevel || "Bachelor's",
      linkedin_url: data.linkedinUrl?.trim() || null,
      cv_url: data.cvUrl?.trim() || null,
      custom_fields: data.customFields ?? {},
      notes: data.notes?.trim() || null,
    });
    if (error) throw new Error(error.message);
    return { candidateCode };
  });

export const advanceCandidateStage = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid(), nextStage: StageEnum }))
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const patch: Record<string, any> = {
      stage: data.nextStage,
      updated_at: new Date().toISOString(),
    };
    if (data.nextStage === "Hiring" || data.nextStage === "Onboarding") {
      patch.hired_at = new Date().toISOString().slice(0, 10);
    }
    const { error } = await admin.from("recruitment_candidates").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const scheduleInterview = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      candidateId: z.string().uuid(),
      requisitionDbId: z.string().uuid(),
      interviewer: z.string().min(1),
      scheduledAt: z.string().min(1),
      round: z.enum(["HR Screen", "Technical", "Final"]),
      interviewMode: z.string().optional(),
      meetingLink: z.string().optional(),
      durationMinutes: z.number().int().min(10).optional(),
      notes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const interviewCode = `INT-${Math.floor(310 + Math.random() * 680)}`;
    const { error } = await admin.from("recruitment_interviews").insert({
      interview_code: interviewCode,
      candidate_id: data.candidateId,
      requisition_id: data.requisitionDbId,
      interviewer: data.interviewer.trim(),
      scheduled_at: data.scheduledAt,
      round: data.round,
      interview_mode: data.interviewMode || "In-Person",
      meeting_link: data.meetingLink?.trim() || null,
      duration_minutes: data.durationMinutes ?? 45,
      outcome: "Scheduled",
      notes: data.notes?.trim() || null,
    });
    if (error) throw new Error(error.message);
    return { interviewCode };
  });

export const updateInterviewOutcome = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      outcome: z.enum(["Scheduled", "Passed", "On Hold", "Rejected"]),
    }),
  )
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const { error } = await admin
      .from("recruitment_interviews")
      .update({ outcome: data.outcome, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createOffer = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      candidateId: z.string().uuid(),
      requisitionDbId: z.string().uuid(),
      salaryEgp: z.number().min(0),
      allowancesEgp: z.number().min(0).optional(),
      bonusEgp: z.number().min(0).optional(),
      employmentType: z.string().optional(),
      probationMonths: z.number().int().min(0).optional(),
      startDate: z.string().optional(),
      expiryDate: z.string().optional(),
      benefitsNotes: z.string().optional(),
      sentAt: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const offerCode = `OFF-${Math.floor(410 + Math.random() * 580)}`;
    const { error } = await admin.from("recruitment_offers").insert({
      offer_code: offerCode,
      candidate_id: data.candidateId,
      requisition_id: data.requisitionDbId,
      salary_egp: data.salaryEgp,
      allowances_egp: data.allowancesEgp ?? 0,
      bonus_egp: data.bonusEgp ?? 0,
      employment_type: data.employmentType || "Full-time",
      probation_months: data.probationMonths ?? 3,
      start_date: data.startDate || null,
      expiry_date: data.expiryDate || null,
      benefits_notes: data.benefitsNotes?.trim() || null,
      sent_at: data.sentAt || new Date().toISOString().slice(0, 10),
      status: "Pending",
    });
    if (error) throw new Error(error.message);
    return { offerCode };
  });

export const updateOfferStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      status: z.enum(["Pending", "Accepted", "Declined"]),
    }),
  )
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const { error } = await admin
      .from("recruitment_offers")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateOnboardingTasks = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid(), completedTasks: z.number().int().min(0) }))
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const { error } = await admin
      .from("recruitment_onboarding")
      .update({ completed_tasks: data.completedTasks, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createCustomField = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      target: z.enum(["requisition", "candidate"]),
      title: z.string().min(1),
      fieldType: z.enum(["yes_no", "choose", "text", "number", "boolean", "date"]),
      options: z.array(z.string()).optional(),
      required: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { admin, userId } = await requireAdminAccess();
    const { data: inserted, error } = await admin
      .from("recruitment_custom_fields")
      .insert({
        target: data.target,
        title: data.title.trim(),
        field_type: data.fieldType,
        options: (data.options ?? []).map((o) => o.trim()).filter(Boolean),
        required: data.required ?? false,
        created_by: userId,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return {
      id: inserted.id,
      target: inserted.target as CustomFieldTarget,
      title: inserted.title,
      fieldType: inserted.field_type as CustomFieldType,
      options: Array.isArray(inserted.options) ? inserted.options : [],
      required: Boolean(inserted.required),
    } satisfies RecruitmentCustomField;
  });

export const deleteCustomField = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const { error } = await admin
      .from("recruitment_custom_fields")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const toggleRequisitionPublished = createServerFn({ method: "POST" })
  .inputValidator(z.object({ dbId: z.string().uuid(), isPublished: z.boolean() }))
  .handler(async ({ data }) => {
    const { admin } = await requireAdminAccess();
    const { error } = await admin
      .from("job_requisitions")
      .update({ is_published: data.isPublished, updated_at: new Date().toISOString() })
      .eq("id", data.dbId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getPublicJobPosting = createServerFn({ method: "GET" })
  .inputValidator(z.object({ reqCode: z.string().min(1) }))
  .handler(async ({ data }) => {
    const code = data.reqCode.trim().toUpperCase();
    const [{ data: row, error }, { data: cfRows }] = await Promise.all([
      (supabase as any)
        .from("job_requisitions")
        .select("*")
        .eq("req_code", code)
        .eq("is_published", true)
        .eq("is_internal_only", false)
        .neq("status", "Closed")
        .maybeSingle(),
      (supabase as any)
        .from("recruitment_custom_fields")
        .select("*")
        .eq("target", "candidate")
        .eq("active", true)
        .order("sort_order", { ascending: true }),
    ]);

    const customFields: RecruitmentCustomField[] = (cfRows ?? []).map((f: any) => ({
      id: f.id,
      target: "candidate",
      title: f.title,
      fieldType: f.field_type as CustomFieldType,
      options: Array.isArray(f.options) ? f.options : [],
      required: Boolean(f.required),
    }));

    if (error && !isMissingRelation(error)) {
      return { posting: null, customFields, isDemo: false };
    }

    if (row) {
      return {
        posting: {
          id: row.req_code,
          dbId: row.id,
          title: row.title,
          department: row.department_name,
          hiringManager: row.hiring_manager,
          location: row.location,
          status: row.status,
          employmentType: row.employment_type ?? "Full-time",
          workMode: row.work_mode ?? "On-site",
          priority: row.priority ?? "Medium",
          experienceLevel: row.experience_level ?? "Mid-Level",
          minExperienceYears: Number(row.min_experience_years ?? 0),
          educationRequirement: row.education_requirement ?? undefined,
          languages: row.languages ?? undefined,
          skills: row.skills ?? undefined,
          benefits: row.benefits ?? undefined,
          shiftSchedule: row.shift_schedule ?? undefined,
          workingDays: row.working_days ?? undefined,
          salaryMin: Number(row.salary_min ?? 0),
          salaryMax: Number(row.salary_max ?? 0),
          description: row.description ?? undefined,
          requirements: row.requirements ?? undefined,
          openings: Number(row.openings ?? 1),
          hired: Number(row.hired_count ?? 0),
          candidates: 0,
          progress: Number(row.progress ?? 10),
          daysOpen: daysBetween(row.opened_at),
          openedAt: row.opened_at,
          costPerHire: Number(row.cost_per_hire ?? 1200),
          isPublished: true,
        } satisfies JobRequisition,
        customFields,
        isDemo: false,
      };
    }

    const demo = INITIAL_REQUISITIONS.find((r) => r.id.toUpperCase() === code) ?? null;
    return { posting: demo, customFields, isDemo: Boolean(demo) };
  });

export const submitPublicJobApplication = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      reqCode: z.string().min(1),
      requisitionDbId: z.string().uuid().optional(),
      fullName: z.string().min(2),
      email: z.string().email(),
      phone: z.string().min(5),
      currentTitle: z.string().optional(),
      currentCompany: z.string().optional(),
      yearsExperience: z.number().min(0).optional(),
      expectedSalaryEgp: z.number().min(0).optional(),
      city: z.string().optional(),
      noticePeriod: z.string().optional(),
      educationLevel: z.string().optional(),
      languages: z.string().optional(),
      linkedinUrl: z.string().optional(),
      cvUrl: z.string().optional(),
      notes: z.string().optional(),
      customFields: z.record(z.string(), z.any()).optional(),
    }),
  )
  .handler(async ({ data }) => {
    if (!data.requisitionDbId) {
      return { ok: true, demo: true, candidateCode: `CAN-${Math.floor(210 + Math.random() * 780)}` };
    }
    const candidateCode = `CAN-${Math.floor(210 + Math.random() * 780)}`;
    const { error } = await (supabase as any).from("recruitment_candidates").insert({
      candidate_code: candidateCode,
      requisition_id: data.requisitionDbId,
      full_name: data.fullName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      stage: "Sourcing",
      source: "Career Site",
      recruiter_name: "Career Site",
      current_title: data.currentTitle?.trim() || null,
      current_company: data.currentCompany?.trim() || null,
      years_experience: data.yearsExperience ?? 0,
      expected_salary_egp: data.expectedSalaryEgp ?? 0,
      city: data.city?.trim() || "Cairo",
      notice_period: data.noticePeriod || "30 days",
      education_level: data.educationLevel || "Bachelor's",
      languages: data.languages?.trim() || "Arabic, English",
      linkedin_url: data.linkedinUrl?.trim() || null,
      cv_url: data.cvUrl?.trim() || null,
      notes: data.notes?.trim() || null,
      custom_fields: data.customFields ?? {},
    });
    if (error) throw new Error(error.message);
    return { ok: true, demo: false, candidateCode };
  });
