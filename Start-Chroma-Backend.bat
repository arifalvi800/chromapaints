@echo off
title Chroma Paints Node.js Backend Server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo ERROR: Node.js is not installed on this computer.
  echo Install Node.js LTS from https://nodejs.org/
  echo Or run in PowerShell: winget install OpenJS.NodeJS.LTS
  echo.
  pause
  exit /b 1
)

echo Starting Chroma Paints Node.js backend and Admin Panel...
node "%~dp0server.js"
pause
