@echo off
cd /d "%~dp0"
python main.py stop
if errorlevel 1 pause

