import ipaddress
import json
import os
import re
import socket
import subprocess
import time
import urllib.request
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse


_ngrok_cache: tuple[float, Optional[str]] = (0.0, None)
_cloudflared_cache: tuple[float, Optional[str]] = (0.0, None)

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
PUBLIC_TUNNEL_FILE = BACKEND_DIR / ".public_tunnel_url"
CLOUDFLARED_METRICS_HOST = "127.0.0.1"
CLOUDFLARED_METRICS_PORT = 45678


def _is_valid_lan_ipv4(ip: str) -> bool:
    """Return True if ip is a non-loopback, non-link-local IPv4 address."""
    if not ip:
        return False
    try:
        addr = ipaddress.IPv4Address(ip.strip())
    except ValueError:
        return False
    if addr.is_loopback or addr.is_link_local or addr.is_unspecified or addr.is_multicast:
        return False
    return True


def is_private_or_local_host(hostname: str) -> bool:
    """Return True if hostname is localhost, 127.0.0.1, testserver, or a private RFC1918 IP."""
    if not hostname:
        return True
    clean = hostname.strip().lower().split(":")[0]
    if clean in ("localhost", "127.0.0.1", "0.0.0.0", "::1", "testserver"):
        return True
    try:
        addr = ipaddress.ip_address(clean)
        return addr.is_private or addr.is_loopback or addr.is_link_local
    except ValueError:
        return False


def get_lan_ip() -> str:
    """
    Dynamically detect the computer's active, reachable LAN IPv4 address.
    Works across Wi-Fi/Ethernet changes without hardcoding any IP address.
    """
    candidates: list[str] = []

    for target_ip, target_port in (("8.8.8.8", 80), ("1.1.1.1", 80), ("10.255.255.255", 1)):
        sock = None
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            sock.settimeout(0.5)
            sock.connect((target_ip, target_port))
            ip = sock.getsockname()[0]
            if _is_valid_lan_ipv4(ip):
                return ip
        except Exception:
            pass
        finally:
            if sock is not None:
                try:
                    sock.close()
                except Exception:
                    pass

    try:
        _, _, ips = socket.gethostbyname_ex(socket.gethostname())
        for ip in ips:
            if _is_valid_lan_ipv4(ip):
                candidates.append(ip)
    except Exception:
        pass

    for prefix in ("192.168.", "10."):
        for ip in candidates:
            if ip.startswith(prefix):
                return ip
    if candidates:
        return candidates[0]

    if os.name == "nt":
        try:
            out = subprocess.check_output(["ipconfig"], text=True, timeout=2)
            for match in re.findall(r"IPv4 Address[.\s]*:\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)", out):
                if _is_valid_lan_ipv4(match):
                    return match
        except Exception:
            pass

    return "127.0.0.1"


def _is_tcp_port_open(host: str, port: int, timeout: float = 0.1) -> bool:
    sock = None
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(timeout)
        return sock.connect_ex((host, port)) == 0
    except Exception:
        return False
    finally:
        if sock is not None:
            try:
                sock.close()
            except Exception:
                pass


def get_cloudflared_url() -> Optional[str]:
    """Return active Cloudflare Quick Tunnel HTTPS URL if cloudflared is running."""
    global _cloudflared_cache
    now = time.monotonic()
    if now - _cloudflared_cache[0] < 5.0:
        return _cloudflared_cache[1]

    metrics_alive = _is_tcp_port_open(CLOUDFLARED_METRICS_HOST, CLOUDFLARED_METRICS_PORT, timeout=0.1)
    if metrics_alive:
        # 1. Query cloudflared metrics quicktunnel endpoint if supported
        try:
            req = urllib.request.Request(
                f"http://{CLOUDFLARED_METRICS_HOST}:{CLOUDFLARED_METRICS_PORT}/quicktunnel",
                headers={"User-Agent": "FastAPI"},
            )
            with urllib.request.urlopen(req, timeout=0.4) as resp:
                data = json.loads(resp.read().decode())
                hostname = (data.get("hostname") or "").strip()
                if hostname:
                    val = f"https://{hostname}" if not hostname.startswith("http") else hostname.rstrip("/")
                    _cloudflared_cache = (now, val)
                    return val
        except Exception:
            pass

        # 2. Fallback to runtime tunnel file written by launcher while cloudflared metrics port is alive
        if PUBLIC_TUNNEL_FILE.is_file():
            try:
                raw = PUBLIC_TUNNEL_FILE.read_text(encoding="utf-8").strip().rstrip("/")
                if raw.startswith("https://") or raw.startswith("http://"):
                    _cloudflared_cache = (now, raw)
                    return raw
            except Exception:
                pass

    _cloudflared_cache = (now, None)
    return None


def get_ngrok_url() -> Optional[str]:
    """Return active ngrok HTTPS/HTTP tunnel URL if ngrok local API is running (cached briefly)."""
    global _ngrok_cache
    now = time.monotonic()
    if now - _ngrok_cache[0] < 5.0:
        return _ngrok_cache[1]

    for env_key in ("PUBLIC_TUNNEL_URL", "NGROK_URL"):
        env_val = os.environ.get(env_key)
        if env_val and env_val.strip():
            val = env_val.strip().rstrip("/")
            _ngrok_cache = (now, val)
            return val

    if _is_tcp_port_open("127.0.0.1", 4040, timeout=0.1):
        try:
            req = urllib.request.Request(
                "http://127.0.0.1:4040/api/tunnels",
                headers={"User-Agent": "FastAPI"},
            )
            with urllib.request.urlopen(req, timeout=0.5) as resp:
                data = json.loads(resp.read().decode())
                for tunnel in data.get("tunnels", []):
                    if tunnel.get("proto") == "https" and tunnel.get("public_url"):
                        val = tunnel["public_url"].rstrip("/")
                        _ngrok_cache = (now, val)
                        return val
                tunnels = data.get("tunnels", [])
                if tunnels and tunnels[0].get("public_url"):
                    val = tunnels[0]["public_url"].rstrip("/")
                    _ngrok_cache = (now, val)
                    return val
        except Exception:
            pass

    _ngrok_cache = (now, None)
    return None


def get_tunnel_url() -> Optional[str]:
    """Return active public HTTPS tunnel URL (Cloudflare Tunnel or ngrok)."""
    return get_cloudflared_url() or get_ngrok_url()


def get_public_frontend_base_url(
    configured_public_url: Optional[str] = None,
    configured_base_url: Optional[str] = None,
    frontend_port: int = 8083,
) -> str:
    """
    Resolve the canonical public frontend URL dynamically:
    1. Active public HTTPS tunnel URL (Cloudflare Tunnel / ngrok)
    2. Explicit non-private/non-localhost domain configured in settings (excluding sample placeholders)
    3. Current host's active LAN IPv4 address with the frontend port
    """
    tunnel_url = get_tunnel_url()
    if tunnel_url:
        return tunnel_url

    for candidate in (configured_public_url, configured_base_url):
        if not candidate:
            continue
        cleaned = candidate.strip().rstrip("/")
        if not cleaned or cleaned.lower() == "auto":
            continue
        parsed = urlparse(cleaned)
        host = (parsed.hostname or "").lower()
        if host and host != "onboarding.hktpl.com" and not is_private_or_local_host(host):
            return cleaned

    lan_ip = get_lan_ip()
    return f"http://{lan_ip}:{frontend_port}"
