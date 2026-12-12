@echo off
cd /d "%~dp0.."
python -B main.py stop
if errorlevel 1 pause
