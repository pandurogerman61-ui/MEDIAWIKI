@echo off
cd /d "%~dp0.."
python -B main.py
if errorlevel 1 (
  echo No se pudo iniciar. Revisa el mensaje anterior y README.md.
  pause
  exit /b 1
)
