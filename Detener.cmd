@echo off
cd /d "%~dp0"
python scripts\local.py stop
if errorlevel 1 pause

