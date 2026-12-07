@echo off
cd /d "%~dp0"
python scripts\local.py start
if errorlevel 1 (
  echo No se pudo iniciar. Revisa el mensaje anterior y README.md.
  pause
  exit /b 1
)
start "" "http://localhost:8080/index.php?title=Especial:GuiaWiki"

