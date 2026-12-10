export type PipelineStage =
  | "Requisition"
  | "Approval"
  | "Sourcing"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Hiring"
  | "Onboarding";

export type RequisitionStatus =
  | "In Progress"
  | "Interviewing"
  | "Sourcing"
  | "Approved"
  | "Closed";

export type EmploymentType = "Full-time" | "Part-time" | "Contract" | "Internship";
export type WorkMode = "On-site" | "Hybrid" | "Remote";
export type RequisitionPriority = "Low" | "Medium" | "High" | "Urgent";

export type CustomFieldType = "yes_no" | "choose" | "text" | "number" | "boolean" | "date";
export type CustomFieldTarget = "requisition" | "candidate";

export interface RecruitmentCustomField {
  id: string;
  target: CustomFieldTarget;
  title: string;
  fieldType: CustomFieldType;
  options: string[];
  required: boolean;
}

export interface RecruitmentLookups {
  departments: string[];
  positions: string[];
  managers: string[];
}

export interface JobRequisition {
  id: string;
  dbId?: string;
  title: string;
  department: string;
  sectionName?: string;
  costCenter?: string;
  hiringReason?: string;
  replacingEmployee?: string;
  recruiterName?: string;
  reportingTo?: string;
  hiringManager: string;
  location: string;
  status: RequisitionStatus;
  employmentType: EmploymentType;
  workMode: WorkMode;
  priority: RequisitionPriority;
  experienceLevel: string;
  minExperienceYears?: number;
  educationRequirement?: string;
  languages?: string;
  skills?: string;
  benefits?: string;
  shiftSchedule?: string;
  workingDays?: string;
  contractDuration?: string;
  probationMonths?: number;
  travelRequired?: string;
  salaryMin: number;
  salaryMax: number;
  targetHireDate?: string;
  applicationDeadline?: string;
  isConfidential?: boolean;
  isInternalOnly?: boolean;
  isPublished?: boolean;
  publishedChannels?: string[];
  budgetApproved?: boolean;
  approvalNotes?: string;
  customFields?: Record<string, any>;
  description?: string;
  requirements?: string;
  openings: number;
  hired: number;
  candidates: number;
  progress: number;
  daysOpen: number;
  openedAt: string;
  costPerHire: number;
}

export interface CandidateItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  reqId: string;
  requisitionDbId?: string;
  jobTitle: string;
  department: string;
  stage: PipelineStage;
  source: "Career Site" | "LinkedIn" | "Job Boards" | "Referrals" | "Other";
  recruiter: string;
  expectedSalaryEgp?: number;
  yearsExperience?: number;
  currentCompany?: string;
  currentTitle?: string;
  city?: string;
  noticePeriod?: string;
  availableFrom?: string;
  referredBy?: string;
  languages?: string;
  gender?: string;
  ageGroup?: string;
  educationLevel?: string;
  linkedinUrl?: string;
  cvUrl?: string;
  customFields?: Record<string, any>;
  notes?: string;
  appliedAt: string;
  rating: number;
}

export interface InterviewItem {
  id: string;
  candidateName: string;
  jobTitle: string;
  department: string;
  interviewer: string;
  date: string;
  round: "HR Screen" | "Technical" | "Final";
  interviewMode?: "In-Person" | "Video Call" | "Phone Screen";
  meetingLink?: string;
  durationMinutes?: number;
  score?: number;
  notes?: string;
  outcome: "Passed" | "On Hold" | "Rejected" | "Scheduled";
}

export interface OfferItem {
  id: string;
  candidateName: string;
  jobTitle: string;
  department: string;
  salaryEgp: number;
  allowancesEgp?: number;
  bonusEgp?: number;
  employmentType?: EmploymentType;
  probationMonths?: number;
  startDate?: string;
  expiryDate?: string;
  benefitsNotes?: string;
  sentAt: string;
  status: "Accepted" | "Declined" | "Pending";
}

export interface OnboardingItem {
  id: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  startDate: string;
  completedTasks: number;
  totalTasks: number;
  buddy: string;
}

export interface RecruiterMetric {
  recruiter: string;
  applications: number;
  hires: number;
  timeToHireDays: number;
  conversionPct: number;
}

export interface SourceMetric {
  source: string;
  applications: number;
  hires: number;
  hireRatePct: number;
}
