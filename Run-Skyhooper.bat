@echo off
setlocal

set "BACKEND_DIR=%~dp0SKY-HOPPER-GAME-backend"
set "API_SCRIPT=%~dp0Sky-Hopper-Game-Front-end\third_page\api.py"

if not exist "%API_SCRIPT%" (
    echo Skyhooper game files were not found.
    pause
    exit /b 1
)

where python >nul 2>nul
if errorlevel 1 (
    echo Python was not found. Install Python and try again.
    pause
    exit /b 1
)

start "Skyhooper Game Server" /D "%BACKEND_DIR%" python "%API_SCRIPT%"
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5000"

endlocal
