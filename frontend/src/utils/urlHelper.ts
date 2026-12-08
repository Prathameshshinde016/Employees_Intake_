import { useSyncExternalStore } from 'react';
import { getApiBaseUrl } from '@/lib/apiClient';

/**
 * Helper to determine the effective canonical base URL for public candidate links
 * and QR codes. Automatically uses active public HTTPS tunnel (4G/5G/Wi-Fi),
 * falling back to the live host LAN IP (never localhost or stale hardcoded IPs).
 */

const PRIVATE_OR_LOCAL_IP_REGEX =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/i;

function isPrivateOrLocalHostname(hostname: string): boolean {
  return PRIVATE_OR_LOCAL_IP_REGEX.test(hostname.trim());
}

function isLocalhostHost(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '0.0.0.0' || lower === '::1';
}

function extractHostname(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function getEffectivePort(): string {
  if (typeof window !== 'undefined' && window.location.port) {
    return window.location.port;
  }
  return '8083';
}

function computeInitialBaseUrl(): string {
  // 1. If accessed directly via public tunnel, production domain, or LAN IP (not localhost)
  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    if (!isLocalhostHost(hostname)) {
      return origin.replace(/\/+$/, '');
    }
  }

  // 2. Explicit external public domain override in build env (never stale private IPs or sample domain)
  const envUrl = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.trim().replace(/\/+$/, '');
  if (envUrl) {
    const envHost = extractHostname(envUrl);
    if (envHost && envHost !== 'onboarding.hktpl.com' && !isPrivateOrLocalHostname(envHost)) {
      return envUrl;
    }
  }

  // 3. Explicit custom external URL override stored manually in localStorage
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('employee_intake_lan_url');
      const customUrl = localStorage.getItem('employee_intake_public_url')?.trim().replace(/\/+$/, '');
      if (customUrl) {
        const customHost = extractHostname(customUrl);
        if (customHost && !isPrivateOrLocalHostname(customHost)) {
          return customUrl;
        }
        localStorage.removeItem('employee_intake_public_url');
      }
    } catch {
      // Ignore storage errors
    }
  }

  // 4. Runtime host LAN IP injected dynamically by Vite server startup (never hardcoded)
  const viteHostIp = (import.meta.env.VITE_DETECTED_LAN_IP as string | undefined)?.trim() || '';
  if (viteHostIp && !isLocalhostHost(viteHostIp)) {
    return `http://${viteHostIp}:${getEffectivePort()}`;
  }

  // 5. Fallback to window origin only if no tunnel or LAN IP has resolved yet
  if (typeof window !== 'undefined') {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
}

let resolvedPublicBaseUrl: string = computeInitialBaseUrl();
const listeners = new Set<() => void>();
let lastRefreshAt = 0;

function setResolvedPublicBaseUrl(nextUrl: string) {
  const cleaned = nextUrl.trim().replace(/\/+$/, '');
  if (!cleaned || cleaned === resolvedPublicBaseUrl) return;
  const host = extractHostname(cleaned);
  if (host && isLocalhostHost(host)) return;
  resolvedPublicBaseUrl = cleaned;
  listeners.forEach((cb) => cb());
}

function subscribePublicBaseUrl(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function refreshPublicBaseUrl(): Promise<string> {
  if (typeof window === 'undefined') return resolvedPublicBaseUrl;
  lastRefreshAt = Date.now();

  const { hostname, origin } = window.location;
  const isLocalBrowser = isLocalhostHost(hostname);

  try {
    const healthRes = await fetch(`${getApiBaseUrl()}/health`, { cache: 'no-store' });
    if (healthRes.ok) {
      const data = await healthRes.json();
      const tunnelUrl = data?.tunnel_public_url || data?.ngrok_public_url;
      if (tunnelUrl) {
        setResolvedPublicBaseUrl(String(tunnelUrl));
        return resolvedPublicBaseUrl;
      }
      if (!isLocalBrowser && !isPrivateOrLocalHostname(hostname)) {
        // Already loaded directly over a public tunnel / custom domain
        setResolvedPublicBaseUrl(origin);
        return resolvedPublicBaseUrl;
      }
      if (isLocalBrowser) {
        if (data?.public_base_url) {
          setResolvedPublicBaseUrl(String(data.public_base_url));
          return resolvedPublicBaseUrl;
        }
        if (data?.server_lan_ip && !isLocalhostHost(String(data.server_lan_ip))) {
          const port = getEffectivePort();
          setResolvedPublicBaseUrl(`http://${String(data.server_lan_ip).trim()}:${port}`);
          return resolvedPublicBaseUrl;
        }
      }
    }
  } catch {
    // Fallback below if backend /health is still booting
  }

  if (isLocalBrowser) {
    try {
      const lanRes = await fetch('/__lan_info', { cache: 'no-store' });
      if (lanRes.ok) {
        const lanData = await lanRes.json();
        if (lanData?.ip && !isLocalhostHost(String(lanData.ip))) {
          const port = getEffectivePort();
          setResolvedPublicBaseUrl(`http://${String(lanData.ip).trim()}:${port}`);
          return resolvedPublicBaseUrl;
        }
      }
    } catch {
      // Ignore if /__lan_info is unavailable
    }
  } else {
    setResolvedPublicBaseUrl(origin);
  }

  return resolvedPublicBaseUrl;
}

// Eagerly resolve live reachable host URL on load and when recruiter refocuses tab
if (typeof window !== 'undefined') {
  void refreshPublicBaseUrl();
  window.addEventListener('focus', () => {
    if (Date.now() - lastRefreshAt > 5000) {
      void refreshPublicBaseUrl();
    }
  });
}

export const getPublicBaseUrl = (): string => {
  return resolvedPublicBaseUrl || computeInitialBaseUrl();
};

export const usePublicBaseUrl = (): string => {
  return useSyncExternalStore(
    subscribePublicBaseUrl,
    getPublicBaseUrl,
    getPublicBaseUrl
  );
};

/**
 * Builds the canonical public application link URL for a candidate token.
 */
export const getFullLinkUrl = (token: string): string => {
  const cleanToken = (token || '').trim();
  return `${getPublicBaseUrl()}/apply/${cleanToken}`;
};

/**
 * React hook that returns the live, reactive canonical candidate URL for a token.
 * Ensures QR codes and displayed URL text always match and update immediately when tunnel/IP resolves.
 */
export const useFullLinkUrl = (token: string): string => {
  const baseUrl = usePublicBaseUrl();
  const cleanToken = (token || '').trim();
  return `${baseUrl}/apply/${cleanToken}`;
};
