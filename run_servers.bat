@echo off
title Employee Intake System Launcher
setlocal enabledelayedexpansion

for /f "usebackq delims=" %%i in (`python -c "import sys; sys.path.insert(0, 'backend'); from app.core.network import get_lan_ip; print(get_lan_ip())" 2^>nul`) do set LAN_IP=%%i
if not defined LAN_IP set LAN_IP=127.0.0.1

echo ========================================================
echo   Starting Employee Intake System (Backend + Frontend)
echo ========================================================
echo.

echo Starting Backend API (FastAPI on http://0.0.0.0:8004)...
start "Employee Intake - Backend API (Port 8004)" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8004 --reload"

echo Starting Frontend (Vite React on http://0.0.0.0:8083)...
start "Employee Intake - Frontend (Port 8083)" cmd /k "cd /d %~dp0frontend && npm.cmd run dev"

echo.
echo ========================================================
echo   Servers are starting in separate windows!
echo   - Local PC:   http://localhost:8083
echo   - Mobile/LAN: http://%LAN_IP%:8083
echo.
echo   IMPORTANT FOR MOBILE / OTHER DEVICES:
echo   1. Phone and PC must be on the SAME Wi-Fi network.
echo   2. Ensure Windows Firewall allows inbound connections on ports 8083 and 8004.
echo ========================================================
pause
