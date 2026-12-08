@echo off
title Stop Employee Intake Public Tunnel
echo Stopping Cloudflare Public Tunnel...
taskkill /F /IM cloudflared.exe >nul 2>&1
if exist "%~dp0backend\.public_tunnel_url" del /F /Q "%~dp0backend\.public_tunnel_url"
echo.
echo Public HTTPS tunnel stopped. QR codes have reverted to local/LAN mode.
pause
