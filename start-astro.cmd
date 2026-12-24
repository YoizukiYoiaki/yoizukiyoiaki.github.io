@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\astro.cmd (
  call npm.cmd ci || goto failed
)
rem Reuse only this project's development server.
node -e "fetch('http://localhost:4321/',{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(3000)}).then(r=>process.exit(r.headers.get('x-yoizuki-preview')==='dev'?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://localhost:4321/"
  exit /b 0
)
call npm.cmd run dev -- --open || goto failed
exit /b 0
:failed
pause
exit /b 1
