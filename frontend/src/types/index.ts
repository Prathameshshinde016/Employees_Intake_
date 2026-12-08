export type Language = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'gu' | 'kn';

export type ApplicationStatus = 'draft' | 'submitted';

export type LinkStatus = 'active' | 'used' | 'expired';

export type Gender = 'male' | 'female' | 'other';

export type JobRole =
  | 'SECURITY_GUARD'
  | 'CLEANING_HOUSEKEEPING'
  | 'DRIVER'
  | 'WAREHOUSE_GENERAL_HELPER'
  | 'SANITARY_WORKER'
  | 'OTHER';

export type SelfieVerificationStatus = 'pending' | 'verified' | 'failed';

export interface ApplicationLink {
  id: number;
  token: string;
  status: LinkStatus;
  created_at: string;
  expires_at: string | null;
  created_by: string | null;
}

export interface CandidatePersonal {
  id: number;
  application_id: number;
  full_name: string | null;
  date_of_birth: string | null;
  gender: Gender | null;
  profile_photo_path: string | null;
  selfie_verification_status: SelfieVerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface CandidateAddress {
  id: number;
  application_id: number;
  present_address: string | null;
  current_pincode: string | null;
  city: string | null;
  state: string | null;
  permanent_address: string | null;
  permanent_same_as_present: boolean;
  created_at: string;
  updated_at: string;
}

export interface CandidateDocumentReadiness {
  id: number;
  application_id: number;
  has_pan_card: boolean | null;
  has_active_bank_account: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface CandidateJobPreference {
  id: number;
  application_id: number;
  job_role: JobRole;
  created_at: string;
}

export interface CandidateApplication {
  id: number;
  application_link_id: number;
  parent_link_id?: number | null;
  selected_language: Language;
  current_step: number;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  personal?: CandidatePersonal;
  address?: CandidateAddress;
  document_readiness?: CandidateDocumentReadiness;
  job_preferences?: CandidateJobPreference[];
}

export interface ApplicationLinkItem {
  id: number;
  token: string;
  title: string | null;
  status: string;
  is_multi_use: boolean;
  created_at: string | null;
  expires_at: string | null;
  created_by: string | null;
  application_link: string;
  total_submissions: number;
  total_drafts: number;
  total_applicants: number;
}

export interface ApplicationLinkListResponse {
  items: ApplicationLinkItem[];
  total: number;
}

export interface CandidateSubmissionSummary {
  id: number;
  reference_number: string | null;
  status: string;
  current_step: number;
  selected_language: string;
  created_at: string;
  submitted_at: string | null;
  full_name: string | null;
  mobile_number: string | null;
  date_of_birth: string | null;
  gender: string | null;
  profile_photo_path: string | null;
  city: string | null;
  state: string | null;
  job_roles: string[];
  registration_token?: string | null;
  registration_url?: string | null;
  qr_code_url?: string | null;
}

export interface CandidateDirectorySummary {
  id: number;
  reference_number: string | null;
  status: string;
  current_step: number;
  selected_language: string;
  created_at: string;
  submitted_at: string | null;
  full_name: string | null;
  mobile_number: string | null;
  date_of_birth: string | null;
  gender: string | null;
  profile_photo_path: string | null;
  city: string | null;
  state: string | null;
  job_roles: string[];
  has_pan_card: boolean | null;
  has_active_bank_account: boolean | null;
  link_id: number | null;
  link_title: string | null;
  registration_token?: string | null;
  registration_url?: string | null;
  qr_code_url?: string | null;
}

export interface CandidateListResponse {
  items: CandidateDirectorySummary[];
  total: number;
  skip: number;
  limit: number;
}

export interface LinkSubmissionsResponse {
  link: ApplicationLinkItem;
  submissions: CandidateSubmissionSummary[];
}

export interface CandidateFullDetailResponse {
  id: number;
  reference_number: string | null;
  status: string;
  current_step: number;
  selected_language: string;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  link_id: number;
  link_token: string;
  link_title: string | null;
  registration_token?: string | null;
  registration_url?: string | null;
  qr_code_url?: string | null;
  personal?: {
    full_name: string | null;
    mobile_number: string | null;
    date_of_birth: string | null;
    gender: string | null;
    profile_photo_path: string | null;
    selfie_verification_status: string;
  } | null;
  address?: {
    present_address: string | null;
    current_pincode: string | null;
    city: string | null;
    state: string | null;
    permanent_address: string | null;
    permanent_same_as_present: boolean;
  } | null;
  document_readiness?: {
    has_pan_card: boolean | null;
    has_active_bank_account: boolean | null;
  } | null;
  job_preferences: string[];
}

