import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import os from 'os';
import type { IncomingMessage, ServerResponse } from 'http';

function getHostLanIp(): string {
  const interfaces = os.networkInterfaces();
  const candidates: Array<{ name: string; address: string; priority: number }> = [];

  for (const [name, infos] of Object.entries(interfaces)) {
    if (!infos) continue;
    const lowerName = name.toLowerCase();
    const isVirtual =
      lowerName.includes('vethernet') ||
      lowerName.includes('virtualbox') ||
      lowerName.includes('vmware') ||
      lowerName.includes('wsl') ||
      lowerName.includes('hyper-v') ||
      lowerName.includes('docker') ||
      lowerName.includes('loopback');

    for (const info of infos) {
      if (info.family !== 'IPv4' || info.internal) continue;
      if (info.address.startsWith('127.') || info.address.startsWith('169.254.')) continue;

      let priority = 10;
      if (isVirtual) priority = 100;
      else if (lowerName.includes('wi-fi') || lowerName.includes('wlan')) priority = 1;
      else if (lowerName.includes('ethernet')) priority = 2;
      else if (info.address.startsWith('192.168.')) priority = 3;
      else if (info.address.startsWith('10.')) priority = 4;

      candidates.push({ name, address: info.address, priority });
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0]?.address || '';
}

function isLocalOrLanHost(rawHostHeader: string | string[] | undefined): boolean {
  const raw = Array.isArray(rawHostHeader) ? rawHostHeader[0] : rawHostHeader;
  if (!raw) return true;
  const host = raw.split(',')[0].trim().split(':')[0].toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1') {
    return true;
  }
  if (/^192\.168\.\d+\.\d+$/.test(host) || /^10\.\d+\.\d+\.\d+$/.test(host)) {
    return true;
  }
  const m172 = /^172\.(\d+)\.\d+\.\d+$/.exec(host);
  if (m172) {
    const oct = Number(m172[1]);
    if (oct >= 16 && oct <= 31) return true;
  }
  return false;
}

function isAllowedPublicApiPath(pathname: string): boolean {
  return (
    pathname === '/api/v1/health' ||
    pathname === '/api/v1/public' ||
    pathname.startsWith('/api/v1/public/') ||
    pathname.startsWith('/api/v1/application-links/resolve-session/')
  );
}

function isAdminUiRoute(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/dashboard' ||
    pathname === '/login' ||
    pathname === '/settings' ||
    pathname === '/templates' ||
    pathname === '/analytics' ||
    pathname === '/links' ||
    pathname.startsWith('/links/') ||
    pathname === '/candidates' ||
    pathname.startsWith('/candidates/')
  );
}

function tunnelSecurityAndLanPlugin(port: number): Plugin {
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const reqUrl = (req.url || '/').split('?')[0];
    const incomingHost = req.headers['x-forwarded-host'] || req.headers.host;
    const isLocal = isLocalOrLanHost(incomingHost);

    if (reqUrl === '/__lan_info') {
      if (!isLocal) {
        res.statusCode = 403;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ detail: 'Not available on public tunnel.' }));
        return;
      }
      const ip = getHostLanIp();
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          ip,
          port,
          url: ip ? `http://${ip}:${port}` : null,
        })
      );
      return;
    }

    if (!isLocal) {
      // Block Swagger/OpenAPI docs & non-public administrative APIs on public tunnel
      if (reqUrl === '/docs' || reqUrl === '/redoc' || reqUrl === '/openapi.json') {
        res.statusCode = 403;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ detail: 'API documentation is disabled on public candidate tunnel.' }));
        return;
      }
      if (reqUrl.startsWith('/api/') && !isAllowedPublicApiPath(reqUrl)) {
        res.statusCode = 403;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ detail: 'Administrative APIs are not accessible over the public tunnel.' }));
        return;
      }
      // Redirect external visitors away from admin/management routes to candidate portal
      if (isAdminUiRoute(reqUrl)) {
        res.statusCode = 302;
        res.setHeader('Location', '/apply');
        res.end();
        return;
      }
    }

    next();
  };

  return {
    name: 'vigilo-tunnel-security-and-lan-info',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

const apiProxyConfig = {
  target: 'http://127.0.0.1:8004',
  changeOrigin: true,
  secure: false,
  configure: (proxy: { on: (event: string, cb: (proxyReq: { setHeader: (k: string, v: string) => void }, req: IncomingMessage) => void) => void }) => {
    proxy.on('proxyReq', (proxyReq, req) => {
      const incomingHost = req.headers['x-forwarded-host'] || req.headers.host;
      if (incomingHost) {
        const hostVal = Array.isArray(incomingHost) ? incomingHost[0] : incomingHost;
        proxyReq.setHeader('X-Forwarded-Host', hostVal);
      }
    });
  },
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tunnelSecurityAndLanPlugin(8083)],
  define: {
    'import.meta.env.VITE_DETECTED_LAN_IP': JSON.stringify(getHostLanIp()),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 8083,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': apiProxyConfig,
    },
  },
  preview: {
    port: 8083,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': apiProxyConfig,
    },
  },
});
