@echo off
echo جاري تشغيل المشروع...
echo.
echo يرجى الانتظار قليلاً...
echo.

cd /d "%~dp0"

node server.js

pause
