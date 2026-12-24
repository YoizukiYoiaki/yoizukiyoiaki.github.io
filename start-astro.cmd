@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\astro.cmd (
  call npm.cmd ci || goto failed
)
call npm.cmd run dev -- --open || goto failed
exit /b 0
:failed
pause
exit /b 1
