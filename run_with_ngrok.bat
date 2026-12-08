@echo off
title Employee Intake System Launcher + ngrok
setlocal enabledelayedexpansion

for /f "usebackq delims=" %%i in (`python -c "import sys; sys.path.insert(0, 'backend'); from app.core.network import get_lan_ip; print(get_lan_ip())" 2^>nul`) do set LAN_IP=%%i
if not defined LAN_IP set LAN_IP=127.0.0.1

echo ========================================================
echo   Starting Employee Intake System with Public ngrok Tunnel
echo ========================================================
echo.

echo Starting Backend API (FastAPI on http://0.0.0.0:8004)...
start "Employee Intake - Backend API (Port 8004)" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8004 --reload"

echo Starting Frontend (Vite React on http://0.0.0.0:8083)...
start "Employee Intake - Frontend (Port 8083)" cmd /k "cd /d %~dp0frontend && npm.cmd run dev"

echo Starting ngrok tunnel for public internet access...
start "Employee Intake - ngrok Tunnel" "%USERPROFILE%\Downloads\ngrok.exe" http 8083

echo.
echo ========================================================
echo   All 3 services are launching in separate windows!
echo   1. Backend API (Port 8004)
echo   2. Frontend UI (Port 8083)
echo   3. ngrok Public Tunnel (Forwarding to 8083)
echo.
echo   - Local PC:       http://localhost:8083
echo   - Same Wi-Fi:     http://%LAN_IP%:8083
echo   - Any Network:    Check the ngrok window for your https://*.ngrok-free.dev URL!
echo ========================================================
pause
