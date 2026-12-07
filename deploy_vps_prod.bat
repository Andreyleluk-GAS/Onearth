@echo off
chcp 65001 >nul
cd /d "%~dp0"
python -X utf8 scripts\deploy_vps_prod.py %*
echo.
pause
