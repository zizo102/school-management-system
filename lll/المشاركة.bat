@echo off
chcp 65001 >nul
echo.
echo  تشغيل سكربت المشاركة...
echo.
powershell.exe -ExecutionPolicy Bypass -File "%~dp0المشاركة.ps1"
pause
