import { apiClient } from '@/lib/apiClient';

export interface HealthResponse {
  status: string;
  app_name: string;
  environment: string;
  server_lan_ip?: string;
  ngrok_public_url?: string | null;
  database: {
    connected: boolean;
    active_database: string;
  };
}

export const healthService = {
  checkHealth: async (): Promise<HealthResponse> => {
    const response = await apiClient.get<HealthResponse>('/health');
    return response.data;
  },
};
