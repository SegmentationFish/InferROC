@echo off
setlocal
cd /d "%~dp0"

rem One instance only: a second copy would fail to bind port 7500 and close instantly.
netstat -ano | findstr ":7500" | findstr LISTENING >nul
if not errorlevel 1 (
  echo InferVK server is already running: http://127.0.0.1:7500/
  start "" "http://127.0.0.1:7500/"
  exit /b 0
)

powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0start-server.ps1"
if errorlevel 1 (
  echo InferVK server failed to start. See %TEMP%\infervk-server.err.log
  pause
  exit /b 1
)

timeout /t 3 /nobreak >nul
netstat -ano | findstr ":7500" | findstr LISTENING >nul
if errorlevel 1 (
  echo InferVK server failed to start. See %TEMP%\infervk-server.err.log
  pause
  exit /b 1
)

echo InferVK server running: http://127.0.0.1:7500/
echo Idle models are unloaded after 10 minutes to release VRAM.
start "" "http://127.0.0.1:7500/"
