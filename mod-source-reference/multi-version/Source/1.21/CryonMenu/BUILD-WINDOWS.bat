@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dp0BUILD-WINDOWS.ps1"
if errorlevel 1 (
 echo Build failed. Review the errors above.
) else (
 echo Build completed. See build\libs.
)
pause
