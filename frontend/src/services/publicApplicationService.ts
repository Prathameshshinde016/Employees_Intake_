import { apiClient } from '@/lib/apiClient';
import type { Language } from '@/types';

export interface CandidatePersonalState {
  id?: number;
  full_name: string | null;
  mobile_number: string | null;
  date_of_birth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  profile_photo_path: string | null;
  selfie_verification_status: string;
}

export interface CandidateAddressState {
  present_address: string | null;
  current_pincode: string | null;
  city: string | null;
  state: string | null;
  permanent_address: string | null;
  permanent_same_as_present: boolean;
}

export interface CandidateDocumentReadinessState {
  id?: number;
  has_pan_card: boolean | null;
  has_active_bank_account: boolean | null;
}

export interface PublicCampaignItem {
  id: number;
  title: string;
  purpose?: string | null;
  description?: string | null;
  token: string;
  status: string;
  created_at?: string | null;
  expires_at?: string | null;
  is_multi_use?: boolean;
}

export interface PublicApplicationState {
  valid: boolean;
  token: string;
  campaign_id?: number | null;
  campaign_title?: string | null;
  selected_language: Language;
  current_step: number;
  status: string;
  reference_number?: string | null;
  submitted_at?: string | null;
  expires_at: string | null;
  parent_token?: string | null;
  is_multi_use?: boolean;
  personal?: CandidatePersonalState | null;
  address?: CandidateAddressState | null;
  document_readiness?: CandidateDocumentReadinessState | null;
  job_preferences?: string[];
}

export interface ApplicationSubmitResult {
  valid: boolean;
  status: string;
  reference_number: string;
  submitted_at: string;
  selected_language: Language;
  session_token?: string;
  parent_token?: string | null;
}

export interface PersonalUpdatePayload {
  full_name?: string | null;
  mobile_number?: string | null;
  date_of_birth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  profile_photo_path?: string | null;
}

export interface AddressUpdatePayload {
  present_address?: string | null;
  current_pincode?: string | null;
  city?: string | null;
  state?: string | null;
  permanent_address?: string | null;
  permanent_same_as_present: boolean;
}

export interface DocumentReadinessUpdatePayload {
  has_pan_card?: boolean | null;
  has_active_bank_account?: boolean | null;
}

export interface JobPreferencesUpdatePayload {
  job_roles: string[];
  validate_completion?: boolean;
}

export interface PhotoUploadResult {
  profile_photo_path: string;
  filename?: string;
  message?: string;
}

export interface ApplicationLinkCreateResult {
  application_link: string;
  token: string;
  status: string;
  expires_at: string | null;
}

export interface CompleteApplicationPayload {
  selected_language?: Language;
  personal: {
    full_name: string;
    mobile_number: string;
    date_of_birth: string;
    gender: 'male' | 'female' | 'other';
    profile_photo_path: string;
  };
  address: {
    present_address: string;
    current_pincode: string;
    city: string;
    state: string;
    permanent_address?: string | null;
    permanent_same_as_present: boolean;
  };
  document_readiness: {
    has_pan_card: boolean;
    has_active_bank_account: boolean;
  };
  job_preferences: string[];
}

export const publicApplicationService = {
  /**
   * Fetches public candidate application state by token.
   * Public endpoint: GET /api/v1/public/applications/{token}
   */
  getPublicApplication: async (token: string): Promise<PublicApplicationState> => {
    const response = await apiClient.get<PublicApplicationState>(`/public/applications/${token}`);
    return response.data;
  },

  /**
   * Saves the candidate's selected language.
   * Public endpoint: PATCH /api/v1/public/applications/{token}/language
   */
  updateLanguage: async (token: string, language: Language): Promise<PublicApplicationState> => {
    const response = await apiClient.patch<PublicApplicationState>(
      `/public/applications/${token}/language`,
      { language }
    );
    return response.data;
  },

  /**
   * Saves candidate Step 1 personal identity details (draft or complete).
   * Public endpoint: PATCH /api/v1/public/applications/{token}/personal
   */
  updatePersonal: async (
    token: string,
    payload: PersonalUpdatePayload
  ): Promise<PublicApplicationState> => {
    const response = await apiClient.patch<PublicApplicationState>(
      `/public/applications/${token}/personal`,
      payload
    );
    return response.data;
  },

  /**
   * Saves candidate Step 2 address details (draft or complete).
   * Public endpoint: PATCH /api/v1/public/applications/{token}/address
   */
  updateAddress: async (
    token: string,
    payload: AddressUpdatePayload
  ): Promise<PublicApplicationState> => {
    const response = await apiClient.patch<PublicApplicationState>(
      `/public/applications/${token}/address`,
      payload
    );
    return response.data;
  },

  /**
   * Saves candidate Step 3 document readiness details (draft or complete).
   * Public endpoint: PATCH /api/v1/public/applications/{token}/document-readiness
   */
  updateDocumentReadiness: async (
    token: string,
    payload: DocumentReadinessUpdatePayload
  ): Promise<PublicApplicationState> => {
    const response = await apiClient.patch<PublicApplicationState>(
      `/public/applications/${token}/document-readiness`,
      payload
    );
    return response.data;
  },

  /**
   * Saves candidate Step 4 job preferences (draft or complete).
   * Public endpoint: PATCH /api/v1/public/applications/{token}/job-preferences
   */
  updateJobPreferences: async (
    token: string,
    payload: JobPreferencesUpdatePayload,
    complete?: boolean
  ): Promise<PublicApplicationState> => {
    const params = complete ? { complete: true } : undefined;
    const response = await apiClient.patch<PublicApplicationState>(
      `/public/applications/${token}/job-preferences`,
      payload,
      { params }
    );
    return response.data;
  },

  /**
   * Uploads candidate profile photo / selfie.
   * Public endpoint: POST /api/v1/public/applications/{token}/photo
   */
  uploadPhoto: async (token: string, file: File): Promise<PhotoUploadResult> => {
    const formData = new FormData();
    const safeName = file.name || 'selfie.jpg';
    formData.append('file', file, safeName);
    const response = await apiClient.post<PhotoUploadResult>(
      `/public/applications/${token}/photo`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  /**
   * Generates secure token-authenticated photo URL for public application.
   * Endpoint: GET /api/v1/public/applications/{token}/photo
   */
  getPhotoUrl: (token: string, photoPath?: string | null): string => {
    const apiUrl = apiClient.defaults.baseURL || '/api/v1';
    const base = `${apiUrl.replace(/\/+$/, '')}/public/applications/${token}/photo`;
    if (photoPath) {
      const filename = photoPath.split(/[\/\\]/).pop();
      if (filename) {
        return `${base}?filename=${encodeURIComponent(filename)}`;
      }
    }
    return base;
  },

  /**
   * Fetches all active recruitment campaigns available for candidate application.
   * Public endpoint: GET /api/v1/public/campaigns
   */
  getActiveCampaigns: async (): Promise<PublicCampaignItem[]> => {
    const response = await apiClient.get<PublicCampaignItem[]>('/public/campaigns');
    return response.data;
  },

  /**
   * Submits candidate application for final review and processing.
   * Atomically submits complete application with all required sections.
   * Public endpoint: POST /api/v1/public/applications/{token}/submit
   */
  submitApplication: async (
    token: string,
    payload?: CompleteApplicationPayload
  ): Promise<ApplicationSubmitResult> => {
    const response = await apiClient.post<ApplicationSubmitResult>(
      `/public/applications/${token}/submit`,
      payload
    );
    return response.data;
  },

  /**
   * Initializes or resolves an independent candidate application session for a QR code / campaign link.
   * Public endpoint: POST /api/v1/public/applications/{token}/session
   */
  resolveSession: async (token: string): Promise<{
    active_token: string;
    parent_token?: string | null;
    campaign_id?: number | null;
    campaign_title?: string | null;
    is_new_session: boolean;
    status: string;
    reference_number?: string | null;
    submitted_at?: string | null;
  }> => {
    try {
      const response = await apiClient.post(`/public/applications/${token}/session`);
      return response.data;
    } catch {
      const fallback = await apiClient.post(`/application-links/resolve-session/${token}`);
      return fallback.data;
    }
  },

  /**
   * Generates a secure application onboarding link.
   * Endpoint: POST /api/v1/application-links
   */
  createTestLink: async (expiresAt?: string): Promise<ApplicationLinkCreateResult> => {
    const response = await apiClient.post<ApplicationLinkCreateResult>('/application-links', {
      expires_at: expiresAt || null,
      created_by: 'candidate_portal',
    });
    return response.data;
  },
};


