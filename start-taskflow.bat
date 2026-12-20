
@echo off
setlocal

title TaskFlow Startup

set "PROJECT_DIR=%~dp0"
set "BACKEND_DIR=%PROJECT_DIR%backend"
set "DESKTOP_EXE=%PROJECT_DIR%desktop\dist\TaskFlow.exe"

echo ==========================================
echo          TASKFLOW STARTUP
echo ==========================================

REM Check whether backend is already running.
powershell -NoProfile -Command "if (Test-NetConnection 127.0.0.1 -Port 5000 -InformationLevel Quiet) { exit 0 } else { exit 1 }"

if errorlevel 1 (
    echo Starting TaskFlow backend...

    start "TaskFlow Backend" /min cmd.exe /k "cd /d ""%BACKEND_DIR%"" && npm start"
) else (
    echo Backend is already running.
)

REM Wait for backend.
echo Waiting for backend...

powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(60); do { Start-Sleep -Seconds 2; $ready=Test-NetConnection 127.0.0.1 -Port 5000 -InformationLevel Quiet } until ($ready -or (Get-Date) -gt $deadline); if (-not $ready) { exit 1 }"

if errorlevel 1 (
    echo ERROR: Backend failed to start.
    pause
    exit /b 1
)

echo Backend is ready.

REM Check desktop executable.
if not exist "%DESKTOP_EXE%" (
    echo ERROR: TaskFlow.exe not found.
    pause
    exit /b 1
)

REM Start desktop only if it is not already running.
tasklist /FI "IMAGENAME eq TaskFlow.exe" | find /I "TaskFlow.exe" >nul

if errorlevel 1 (
    echo Starting TaskFlow Desktop Reminder...
    start "" /D "%PROJECT_DIR%desktop" "%DESKTOP_EXE%"
) else (
    echo Desktop reminder is already running.
)

echo.
echo TaskFlow startup completed successfully.

endlocal
exit /b 0
