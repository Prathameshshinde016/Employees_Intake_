@echo off
title Employee Intake System - Public HTTPS Tunnel (4G / 5G / Any Wi-Fi)
setlocal enabledelayedexpansion

echo ============================================================================
echo   Employee Intake System - Public HTTPS Tunnel Launcher (Cloudflare)
echo ============================================================================
echo.

if not exist "%~dp0tools\cloudflared.exe" (
    echo Downloading Cloudflare Tunnel client ^(cloudflared.exe^)...
    if not exist "%~dp0tools" mkdir "%~dp0tools"
    powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile '%~dp0tools\cloudflared.exe'"
)

powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 8004 -State Listen -ErrorAction SilentlyContinue)) { exit 1 }"
if errorlevel 1 (
    echo Starting Backend API on http://0.0.0.0:8004...
    start "Employee Intake - Backend API (Port 8004)" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8004 --reload"
) else (
    echo Backend API already running on port 8004.
)

powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 8083 -State Listen -ErrorAction SilentlyContinue)) { exit 1 }"
if errorlevel 1 (
    echo Starting Frontend on http://0.0.0.0:8083...
    start "Employee Intake - Frontend (Port 8083)" cmd /k "cd /d %~dp0frontend && npm.cmd run dev"
) else (
    echo Frontend already running on port 8083.
)

echo.
echo Launching Public HTTPS Tunnel -> http://127.0.0.1:8083 ...
echo Keep this window open while candidates scan QR codes on 4G/5G/Wi-Fi.
echo Run stop_public_tunnel.bat (or close this window) to stop public access.
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start_tunnel.ps1"
