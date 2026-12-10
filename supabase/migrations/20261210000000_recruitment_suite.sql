-- Migration: 20261210000000_recruitment_suite.sql
-- Description: End-to-end Recruitment & Talent Acquisition schema (requisitions, candidates, interviews, offers, onboarding)

-- 1. Job Requisitions
CREATE TABLE IF NOT EXISTS public.job_requisitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  req_code text NOT NULL UNIQUE,
  title text NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  department_name text NOT NULL DEFAULT 'General',
  hiring_manager text NOT NULL DEFAULT 'HR Admin',
  location text NOT NULL DEFAULT 'Cairo HQ',
  status text NOT NULL DEFAULT 'Approved'
    CHECK (status IN ('In Progress', 'Interviewing', 'Sourcing', 'Approved', 'Closed')),
  openings integer NOT NULL DEFAULT 1 CHECK (openings >= 1),
  hired_count integer NOT NULL DEFAULT 0 CHECK (hired_count >= 0),
  progress integer NOT NULL DEFAULT 10 CHECK (progress >= 0 AND progress <= 100),
  section_name text,
  cost_center text,
  hiring_reason text NOT NULL DEFAULT 'New Headcount',
  replacing_employee text,
  recruiter_name text DEFAULT 'HR Team',
  reporting_to text,
  employment_type text NOT NULL DEFAULT 'Full-time'
    CHECK (employment_type IN ('Full-time', 'Part-time', 'Contract', 'Internship')),
  work_mode text NOT NULL DEFAULT 'On-site'
    CHECK (work_mode IN ('On-site', 'Hybrid', 'Remote')),
  priority text NOT NULL DEFAULT 'Medium'
    CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  experience_level text NOT NULL DEFAULT 'Mid-Level',
  min_experience_years integer DEFAULT 0 CHECK (min_experience_years >= 0),
  education_requirement text DEFAULT 'Bachelor''s Degree',
  languages text DEFAULT 'Arabic, English',
  skills text,
  benefits text,
  shift_schedule text DEFAULT 'Day Shift (9–5)',
  working_days text DEFAULT 'Sunday – Thursday',
  contract_duration text DEFAULT 'Permanent',
  probation_months integer DEFAULT 3 CHECK (probation_months >= 0),
  travel_required text DEFAULT 'None',
  salary_min numeric DEFAULT 0 CHECK (salary_min >= 0),
  salary_max numeric DEFAULT 0 CHECK (salary_max >= 0),
  target_hire_date date,
  application_deadline date,
  is_confidential boolean NOT NULL DEFAULT false,
  is_internal_only boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  published_channels text[] NOT NULL DEFAULT ARRAY['Career Site'],
  budget_approved boolean NOT NULL DEFAULT true,
  approval_notes text,
  custom_fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  requirements text,
  cost_per_hire numeric NOT NULL DEFAULT 1200 CHECK (cost_per_hire >= 0),
  opened_at date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_job_requisitions_status_opened
  ON public.job_requisitions(status, opened_at DESC);

ALTER TABLE public.job_requisitions
  ADD COLUMN IF NOT EXISTS section_name text,
  ADD COLUMN IF NOT EXISTS cost_center text,
  ADD COLUMN IF NOT EXISTS hiring_reason text NOT NULL DEFAULT 'New Headcount',
  ADD COLUMN IF NOT EXISTS replacing_employee text,
  ADD COLUMN IF NOT EXISTS recruiter_name text DEFAULT 'HR Team',
  ADD COLUMN IF NOT EXISTS reporting_to text,
  ADD COLUMN IF NOT EXISTS employment_type text NOT NULL DEFAULT 'Full-time',
  ADD COLUMN IF NOT EXISTS work_mode text NOT NULL DEFAULT 'On-site',
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS experience_level text NOT NULL DEFAULT 'Mid-Level',
  ADD COLUMN IF NOT EXISTS min_experience_years integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS education_requirement text DEFAULT 'Bachelor''s Degree',
  ADD COLUMN IF NOT EXISTS languages text DEFAULT 'Arabic, English',
  ADD COLUMN IF NOT EXISTS skills text,
  ADD COLUMN IF NOT EXISTS benefits text,
  ADD COLUMN IF NOT EXISTS shift_schedule text DEFAULT 'Day Shift (9–5)',
  ADD COLUMN IF NOT EXISTS working_days text DEFAULT 'Sunday – Thursday',
  ADD COLUMN IF NOT EXISTS contract_duration text DEFAULT 'Permanent',
  ADD COLUMN IF NOT EXISTS probation_months integer DEFAULT 3,
  ADD COLUMN IF NOT EXISTS travel_required text DEFAULT 'None',
  ADD COLUMN IF NOT EXISTS salary_min numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS salary_max numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS target_hire_date date,
  ADD COLUMN IF NOT EXISTS application_deadline date,
  ADD COLUMN IF NOT EXISTS is_confidential boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_internal_only boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS published_channels text[] NOT NULL DEFAULT ARRAY['Career Site'],
  ADD COLUMN IF NOT EXISTS budget_approved boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS approval_notes text,
  ADD COLUMN IF NOT EXISTS custom_fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS requirements text;

-- 2. Candidates
CREATE TABLE IF NOT EXISTS public.recruitment_candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_code text NOT NULL UNIQUE,
  requisition_id uuid NOT NULL REFERENCES public.job_requisitions(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  stage text NOT NULL DEFAULT 'Sourcing'
    CHECK (stage IN ('Requisition', 'Approval', 'Sourcing', 'Screening', 'Interview', 'Offer', 'Hiring', 'Onboarding')),
  source text NOT NULL DEFAULT 'Career Site'
    CHECK (source IN ('Career Site', 'LinkedIn', 'Job Boards', 'Referrals', 'Other')),
  recruiter_name text NOT NULL DEFAULT 'HR Team',
  gender text DEFAULT 'Male',
  age_group text DEFAULT '28–35 yrs',
  education_level text DEFAULT 'Bachelor''s',
  expected_salary_egp numeric DEFAULT 0 CHECK (expected_salary_egp >= 0),
  years_experience numeric DEFAULT 0 CHECK (years_experience >= 0),
  current_company text,
  current_title text,
  city text DEFAULT 'Cairo',
  notice_period text DEFAULT '30 days',
  available_from date,
  referred_by text,
  languages text DEFAULT 'Arabic, English',
  linkedin_url text,
  cv_url text,
  custom_fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  rating numeric NOT NULL DEFAULT 4.5 CHECK (rating >= 0 AND rating <= 5),
  applied_at date NOT NULL DEFAULT CURRENT_DATE,
  hired_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recruitment_candidates_req_stage
  ON public.recruitment_candidates(requisition_id, stage);

ALTER TABLE public.recruitment_candidates
  ADD COLUMN IF NOT EXISTS expected_salary_egp numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS years_experience numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_company text,
  ADD COLUMN IF NOT EXISTS current_title text,
  ADD COLUMN IF NOT EXISTS city text DEFAULT 'Cairo',
  ADD COLUMN IF NOT EXISTS notice_period text DEFAULT '30 days',
  ADD COLUMN IF NOT EXISTS available_from date,
  ADD COLUMN IF NOT EXISTS referred_by text,
  ADD COLUMN IF NOT EXISTS languages text DEFAULT 'Arabic, English',
  ADD COLUMN IF NOT EXISTS linkedin_url text,
  ADD COLUMN IF NOT EXISTS cv_url text,
  ADD COLUMN IF NOT EXISTS custom_fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS notes text;

-- 3. Interviews
CREATE TABLE IF NOT EXISTS public.recruitment_interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_code text NOT NULL UNIQUE,
  candidate_id uuid NOT NULL REFERENCES public.recruitment_candidates(id) ON DELETE CASCADE,
  requisition_id uuid NOT NULL REFERENCES public.job_requisitions(id) ON DELETE CASCADE,
  interviewer text NOT NULL,
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  round text NOT NULL DEFAULT 'HR Screen'
    CHECK (round IN ('HR Screen', 'Technical', 'Final')),
  interview_mode text NOT NULL DEFAULT 'In-Person',
  meeting_link text,
  duration_minutes integer NOT NULL DEFAULT 45 CHECK (duration_minutes >= 10),
  score numeric CHECK (score >= 0 AND score <= 5),
  outcome text NOT NULL DEFAULT 'Scheduled'
    CHECK (outcome IN ('Scheduled', 'Passed', 'On Hold', 'Rejected')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recruitment_interviews_cand
  ON public.recruitment_interviews(candidate_id, scheduled_at DESC);

ALTER TABLE public.recruitment_interviews
  ADD COLUMN IF NOT EXISTS interview_mode text NOT NULL DEFAULT 'In-Person',
  ADD COLUMN IF NOT EXISTS meeting_link text,
  ADD COLUMN IF NOT EXISTS duration_minutes integer NOT NULL DEFAULT 45,
  ADD COLUMN IF NOT EXISTS score numeric;

-- 4. Offers
CREATE TABLE IF NOT EXISTS public.recruitment_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_code text NOT NULL UNIQUE,
  candidate_id uuid NOT NULL REFERENCES public.recruitment_candidates(id) ON DELETE CASCADE,
  requisition_id uuid NOT NULL REFERENCES public.job_requisitions(id) ON DELETE CASCADE,
  salary_egp numeric NOT NULL DEFAULT 0 CHECK (salary_egp >= 0),
  allowances_egp numeric NOT NULL DEFAULT 0 CHECK (allowances_egp >= 0),
  bonus_egp numeric NOT NULL DEFAULT 0 CHECK (bonus_egp >= 0),
  employment_type text NOT NULL DEFAULT 'Full-time',
  probation_months integer NOT NULL DEFAULT 3,
  start_date date,
  expiry_date date,
  benefits_notes text,
  sent_at date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Accepted', 'Declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.recruitment_offers
  ADD COLUMN IF NOT EXISTS allowances_egp numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bonus_egp numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS employment_type text NOT NULL DEFAULT 'Full-time',
  ADD COLUMN IF NOT EXISTS probation_months integer NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS expiry_date date,
  ADD COLUMN IF NOT EXISTS benefits_notes text;

-- 5. Onboarding Checklists
CREATE TABLE IF NOT EXISTS public.recruitment_onboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  onboarding_code text NOT NULL UNIQUE,
  candidate_id uuid REFERENCES public.recruitment_candidates(id) ON DELETE SET NULL,
  employee_name text NOT NULL,
  job_title text NOT NULL,
  department_name text NOT NULL DEFAULT 'General',
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  completed_tasks integer NOT NULL DEFAULT 0 CHECK (completed_tasks >= 0),
  total_tasks integer NOT NULL DEFAULT 8 CHECK (total_tasks >= 1),
  buddy text NOT NULL DEFAULT 'HR Buddy',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recruitment_custom_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target text NOT NULL DEFAULT 'requisition'
    CHECK (target IN ('requisition', 'candidate')),
  title text NOT NULL,
  field_type text NOT NULL
    CHECK (field_type IN ('yes_no', 'choose', 'text', 'number', 'boolean', 'date')),
  options text[] NOT NULL DEFAULT '{}',
  required boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.job_requisitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_onboarding ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_custom_fields ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_requisitions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruitment_candidates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruitment_interviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruitment_offers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruitment_onboarding TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruitment_custom_fields TO authenticated;

-- RLS Policies (Admin / HR full management; Manager read)
DROP POLICY IF EXISTS "recruitment_reqs_read" ON public.job_requisitions;
CREATE POLICY "recruitment_reqs_read" ON public.job_requisitions
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'hr')
    OR public.has_role(auth.uid(), 'manager')
  );

DROP POLICY IF EXISTS "recruitment_reqs_public_read" ON public.job_requisitions;
CREATE POLICY "recruitment_reqs_public_read" ON public.job_requisitions
  FOR SELECT TO anon
  USING (is_published = true AND is_internal_only = false AND status <> 'Closed');

DROP POLICY IF EXISTS "recruitment_custom_fields_public_read" ON public.recruitment_custom_fields;
CREATE POLICY "recruitment_custom_fields_public_read" ON public.recruitment_custom_fields
  FOR SELECT TO anon
  USING (target = 'candidate' AND active = true);

DROP POLICY IF EXISTS "recruitment_cands_public_apply" ON public.recruitment_candidates;
CREATE POLICY "recruitment_cands_public_apply" ON public.recruitment_candidates
  FOR INSERT TO anon
  WITH CHECK (
    requisition_id IN (
      SELECT id FROM public.job_requisitions
      WHERE is_published = true AND is_internal_only = false AND status <> 'Closed'
    )
  );

DROP POLICY IF EXISTS "recruitment_reqs_manage" ON public.job_requisitions;
CREATE POLICY "recruitment_reqs_manage" ON public.job_requisitions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));

DROP POLICY IF EXISTS "recruitment_cands_manage" ON public.recruitment_candidates;
CREATE POLICY "recruitment_cands_manage" ON public.recruitment_candidates
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));

DROP POLICY IF EXISTS "recruitment_interviews_manage" ON public.recruitment_interviews;
CREATE POLICY "recruitment_interviews_manage" ON public.recruitment_interviews
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));

DROP POLICY IF EXISTS "recruitment_offers_manage" ON public.recruitment_offers;
CREATE POLICY "recruitment_offers_manage" ON public.recruitment_offers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));

DROP POLICY IF EXISTS "recruitment_onboarding_manage" ON public.recruitment_onboarding;
CREATE POLICY "recruitment_onboarding_manage" ON public.recruitment_onboarding
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));

DROP POLICY IF EXISTS "recruitment_custom_fields_select" ON public.recruitment_custom_fields;
CREATE POLICY "recruitment_custom_fields_select" ON public.recruitment_custom_fields
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "recruitment_custom_fields_manage" ON public.recruitment_custom_fields;
CREATE POLICY "recruitment_custom_fields_manage" ON public.recruitment_custom_fields
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr'));
