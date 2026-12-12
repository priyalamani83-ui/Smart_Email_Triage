@echo off
REM Smart Email Triage - one link: builds (if needed) and serves UI + API
REM from a single process at http://127.0.0.1:8000
cd /d "%~dp0"
py app.py %*
pause
