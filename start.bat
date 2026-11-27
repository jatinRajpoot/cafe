@echo off
setlocal
title Sudha Cafe - Full-Stack Server

echo ==============================================================
echo   Sudha Cafe - One-Click Full-Stack Launcher
echo ==============================================================
echo.

where java >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Java 17 is not installed on this computer.
    echo Please download and install Java 17 from:
    echo   https://adoptium.net/temurin/releases/?version=17
    echo.
    pause
    exit /b 1
)

cd /d "%~dp0backend"

if /I "%~1"=="--build" goto do_build
if not exist "target\sudha-cafe-backend-1.0.0.jar" goto do_build
goto start_app

:do_build
echo [1/2] Building Sudha Cafe (first time may take 1-2 minutes)...
call mvnw.cmd package -DskipTests
if errorlevel 1 (
    echo.
    echo [ERROR] Build failed. Make sure you have internet access for the first build.
    pause
    exit /b 1
)

:start_app
echo.
echo [2/2] Starting Sudha Cafe (Frontend + Backend + Built-in Database)...
echo.
echo   Website:     http://localhost:8080
echo   Menu:        http://localhost:8080/menu.html
echo   Admin Panel: http://localhost:8080/admin.html  (Login: admin / admin123)
echo.
echo   Opening browser automatically in a few seconds...
echo   Keep this window open while using the website. Press Ctrl+C to stop.
echo ==============================================================

start "" /B powershell -NoProfile -WindowStyle Hidden -Command "for ($i=0; $i -lt 40; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing http://localhost:8080/api/menu -TimeoutSec 1; if ($r.StatusCode -eq 200) { Start-Process 'http://localhost:8080'; break } } catch {}; Start-Sleep -Milliseconds 500 }"

java -jar target\sudha-cafe-backend-1.0.0.jar
pause
