@echo off
echo Iniciando Relatorio de Qualidade Velotax...
echo Acesse: http://127.0.0.1:8080
echo.
cd /d "%~dp0"
python -m http.server 8080 2>nul
if errorlevel 1 (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servir.ps1"
)
