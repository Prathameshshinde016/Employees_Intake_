import axios from 'axios';

export function getApiBaseUrl(): string {
  // 1. Explicit environment variable override
  if (import.meta.env.VITE_API_URL) {
    return (import.meta.env.VITE_API_URL as string).replace(/\/+$/, '');
  }

  // 2. Browser runtime:
  // Use relative path '/api/v1' so all API requests share the exact origin of the loaded page.
  // In development, Vite's dev server on port 8083 proxies '/api' directly to FastAPI on port 8004.
  // In production, the reverse proxy routes '/api' to backend.
  // This guarantees 100% same-origin requests, eliminating CORS preflight, Private Network Access blocks,
  // and mobile cross-port network errors completely.
  if (typeof window !== 'undefined') {
    return '/api/v1';
  }

  return '/api/v1';
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config) => {
    // If request payload is FormData (e.g. photo upload), remove Content-Type
    // so the browser automatically sets multipart/form-data with the correct boundary parameter
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    return Promise.reject(error);
  }
);
