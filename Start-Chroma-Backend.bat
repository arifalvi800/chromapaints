@echo off
title Chroma Paints Backend Server
cd /d "%~dp0"
echo Starting Chroma Paints local backend and Admin Panel...
powershell -NoProfile -NoExit -ExecutionPolicy Bypass -File "%~dp0server.ps1"

