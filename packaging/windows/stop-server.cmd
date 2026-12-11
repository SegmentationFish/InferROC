@echo off
setlocal
rem Ask the running server to release VRAM first, then stop exactly that process.
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -Method POST -TimeoutSec 5 http://127.0.0.1:7500/api/unload | Out-Null } catch {}; $f = Join-Path $env:TEMP 'infervk-server.pid'; if (Test-Path $f) { $procId = Get-Content $f; Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue; Remove-Item $f -Force -ErrorAction SilentlyContinue }"
echo InferVK server stopped.
