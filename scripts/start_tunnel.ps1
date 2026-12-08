$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Cloudflared = Join-Path $RepoRoot "tools\cloudflared.exe"
$TunnelFile = Join-Path $RepoRoot "backend\.public_tunnel_url"
$LogFile = Join-Path $RepoRoot "tools\cloudflared_tunnel.log"

if (-not (Test-Path $Cloudflared)) {
    Write-Error "cloudflared.exe not found at $Cloudflared"
    exit 1
}

if (Test-Path $TunnelFile) { Remove-Item $TunnelFile -Force }
if (Test-Path $LogFile) { Remove-Item $LogFile -Force }

# Stop any prior orphaned cloudflared quick tunnel
Get-Process -Name cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

$proc = Start-Process -FilePath $Cloudflared `
    -ArgumentList @("tunnel", "--url", "http://127.0.0.1:8083", "--metrics", "127.0.0.1:45678", "--no-autoupdate", "--logfile", $LogFile) `
    -PassThru -NoNewWindow

try {
    $publicUrl = $null
    for ($i = 0; $i -lt 45; $i++) {
        Start-Sleep -Seconds 1
        if ($proc.HasExited) {
            Write-Error "cloudflared exited unexpectedly with code $($proc.ExitCode)"
            exit 1
        }
        try {
            $resp = Invoke-RestMethod -Uri "http://127.0.0.1:45678/quicktunnel" -TimeoutSec 2
            if ($resp.hostname) {
                $publicUrl = "https://$($resp.hostname)"
                break
            }
        } catch {
            if (Test-Path $LogFile) {
                $content = Get-Content $LogFile -Raw -ErrorAction SilentlyContinue
                if ($content -match '(https://[a-zA-Z0-9-]+\.trycloudflare\.com)') {
                    $publicUrl = $Matches[1]
                    break
                }
            }
        }
    }

    if ($publicUrl) {
        Set-Content -Path $TunnelFile -Value $publicUrl -NoNewline -Encoding UTF8
        Write-Host ""
        Write-Host "============================================================================" -ForegroundColor Cyan
        Write-Host "  PUBLIC HTTPS TUNNEL IS LIVE!" -ForegroundColor Green
        Write-Host "  Public Candidate URL : $publicUrl/apply" -ForegroundColor Yellow
        Write-Host "  Recruiter Portal     : http://localhost:8083/links" -ForegroundColor White
        Write-Host "  (All QR codes & application links now use this HTTPS URL automatically)" -ForegroundColor Gray
        Write-Host "  Press Ctrl+C or run stop_public_tunnel.bat to shut down." -ForegroundColor Gray
        Write-Host "============================================================================" -ForegroundColor Cyan
        Write-Host ""
    } else {
        Write-Warning "Tunnel started, but could not confirm hostname within 45s. Check $LogFile."
    }

    $proc.WaitForExit()
} finally {
    if (Test-Path $TunnelFile) { Remove-Item $TunnelFile -Force -ErrorAction SilentlyContinue }
    if ($proc -and -not $proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    }
}
