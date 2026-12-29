@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo   Such-Proxy fuer das Pornhub-Popup startet ...
echo   Fenster offen lassen. Beenden: Strg+C
echo.
python proxy.py
pause
