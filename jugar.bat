@echo off
cd /d "%~dp0"
echo Iniciando CVSTODIA // ASCII en http://127.0.0.1:5179/ ...
start "" http://127.0.0.1:5179/
pnpm run dev -- --host 127.0.0.1 --port 5179
pause
