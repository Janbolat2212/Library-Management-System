@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0set-autostart.ps1" -Disable
pause
