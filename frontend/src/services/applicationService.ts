import { apiClient } from '@/lib/apiClient';
import type {
  CandidateApplication,
  ApplicationLink,
  ApplicationLinkItem,
  ApplicationLinkListResponse,
  CandidateListResponse,
  LinkSubmissionsResponse,
  CandidateFullDetailResponse,
} from '@/types';

export interface CreateLinkParams {
  title?: string;
  expires_at?: string | null;
  created_by?: string;
  is_multi_use?: boolean;
}

export interface CandidateListParams {
  skip?: number;
  limit?: number;
  search?: string;
  status?: string;
  job_role?: string;
  selected_language?: string;
  has_pan_card?: boolean;
  has_active_bank_account?: boolean;
  link_id?: number;
  sort_by?: 'created_at' | 'submitted_at';
  sort_order?: 'asc' | 'desc';
}

export const applicationService = {
  listCandidates: async (params: CandidateListParams = {}): Promise<CandidateListResponse> => {
    const cleanParams: Record<string, any> = {};
    if (params.skip !== undefined) cleanParams.skip = params.skip;
    if (params.limit !== undefined) cleanParams.limit = params.limit;
    if (params.search && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.status && params.status !== 'all') cleanParams.status = params.status;
    if (params.job_role && params.job_role !== 'all') cleanParams.job_role = params.job_role;
    if (params.selected_language && params.selected_language !== 'all') cleanParams.selected_language = params.selected_language;
    if (params.has_pan_card !== undefined) cleanParams.has_pan_card = params.has_pan_card;
    if (params.has_active_bank_account !== undefined) cleanParams.has_active_bank_account = params.has_active_bank_account;
    if (params.link_id !== undefined && params.link_id !== 0) cleanParams.link_id = params.link_id;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_order) cleanParams.sort_order = params.sort_order;

    const response = await apiClient.get<CandidateListResponse>('/candidates', {
      params: cleanParams,
    });
    return response.data;
  },

  createLink: async (params: CreateLinkParams = {}): Promise<ApplicationLinkItem> => {
    const response = await apiClient.post<ApplicationLinkItem>('/application-links', params);
    return response.data;
  },

  listLinks: async (skip: number = 0, limit: number = 50, search?: string): Promise<ApplicationLinkListResponse> => {
    const response = await apiClient.get<ApplicationLinkListResponse>('/application-links', {
      params: { skip, limit, search: search || undefined },
    });
    return response.data;
  },

  getLinkSubmissions: async (linkId: number): Promise<LinkSubmissionsResponse> => {
    const response = await apiClient.get<LinkSubmissionsResponse>(`/application-links/${linkId}`);
    return response.data;
  },

  deleteLink: async (linkId: number): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete<{ success: boolean; message: string }>(`/application-links/${linkId}`);
    return response.data;
  },

  updateLinkStatus: async (linkId: number, status: 'ACTIVE' | 'INACTIVE'): Promise<{ success: boolean; id: number; status: string; message: string }> => {
    const response = await apiClient.patch<{ success: boolean; id: number; status: string; message: string }>(
      `/application-links/${linkId}/status`,
      { status }
    );
    return response.data;
  },

  getCandidateFullDetail: async (applicationId: number): Promise<CandidateFullDetailResponse> => {
    const response = await apiClient.get<CandidateFullDetailResponse>(`/application-links/submissions/${applicationId}`);
    return response.data;
  },

  resolveSession: async (token: string): Promise<{ active_token: string; is_new_session: boolean }> => {
    const response = await apiClient.post<{ active_token: string; is_new_session: boolean }>(
      `/application-links/resolve-session/${token}`
    );
    return response.data;
  },

  getLinkDetails: async (token: string): Promise<ApplicationLink> => {
    const response = await apiClient.get<ApplicationLink>(`/links/${token}`);
    return response.data;
  },

  getApplication: async (applicationId: number): Promise<CandidateApplication> => {
    const response = await apiClient.get<CandidateApplication>(`/applications/${applicationId}`);
    return response.data;
  },

  updateCandidateStatus: async (candidateId: number, status: string): Promise<{ id: number; status: string }> => {
    const response = await apiClient.patch<{ id: number; status: string }>(`/candidates/${candidateId}/status`, { status });
    return response.data;
  },
};
