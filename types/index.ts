export type JobStatus = 'saved' | 'applied' | 'interview' | 'rejected' | 'offer';

export type Profile = {
  id: string;
  skills: string[] | null;
  experience_summary: string | null;
  target_roles: string[] | null;
};

export type CompanyRecommendation = 'apply' | 'maybe' | 'skip';

export type CompanySignals = {
  positives: string[];
  cautions: string[];
  adjusted_red_flags: string[];
  recommendation: CompanyRecommendation;
  reason: string;
};

export type Job = {
  id: string;
  user_id: string | null;
  title: string | null;
  company: string | null;
  raw_text: string | null;
  score: number | null;
  matched_keywords: string[] | null;
  missing_keywords: string[] | null;
  red_flags: string[] | null;
  summary: string | null;
  status: JobStatus;
  created_at: string;
  recommendation: CompanyRecommendation | null;
  signals: CompanySignals | null;
};

export type HiresJuniors = 'yes' | 'sometimes' | 'rarely' | 'unknown';
export type FlexibleStartSalary = 'yes' | 'maybe' | 'no' | 'unknown';

export type Company = {
  id: string;
  user_id: string | null;
  name: string | null;
  name_normalized: string | null;
  hires_juniors: HiresJuniors;
  portfolio_over_experience: boolean;
  flexible_start_salary: FlexibleStartSalary;
  offers_internships: boolean;
  source: string | null;
  notes: string | null;
  created_at: string;
};
