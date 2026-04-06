@echo off
REM DADY AJS - Apartment Management System Startup Script

echo ==========================================
echo 🏢 DADY AJS Startup Script
echo ==========================================
echo.

REM Check if MySQL is running
echo Checking MySQL Status...
netstat -ano | findstr ":3307" >nul
if errorlevel 1 (
    echo ⚠️ MySQL is not running on port 3307
    echo Please start XAMPP MySQL service manually
    echo.
) else (
    echo ✅ MySQL is running
)

REM Kill existing Node processes
echo Cleaning up old processes...
taskkill /F /IM node.exe 2>nul

REM Wait a moment
timeout /t 2 /nobreak

REM Check if npm is available
where npm >nul 2>&1
if errorlevel 1 (
    echo.
    echo npm was not found on this computer.
    echo Install Node.js LTS from: https://nodejs.org
    echo After installing, close and reopen this terminal, then run this script again.
    pause
    exit /b 1
)

REM Start the Node server
echo.
echo Starting DADY AJS Server...
cd "%~dp0"
call npm start

pause
