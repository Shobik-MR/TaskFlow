
@echo off
title TaskFlow Startup

set "PROJECT_DIR=%~dp0"

echo Starting TaskFlow Backend...

start "TaskFlow Backend" /min cmd /k "cd /d "%PROJECT_DIR%backend" && npm start"

echo Waiting for backend...

powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(60); do { Start-Sleep -Seconds 2; $ready=Test-NetConnection 127.0.0.1 -Port 5000 -InformationLevel Quiet } until ($ready -or (Get-Date) -gt $deadline); if (-not $ready) { exit 1 }"

if errorlevel 1 (
    echo Backend failed to start.
    pause
    exit /b 1
)

echo Starting Desktop Application...

start "" /D "%PROJECT_DIR%desktop" "%PROJECT_DIR%desktop\dist\TaskFlow.exe"

echo TaskFlow startup completed.
exit
