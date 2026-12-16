@echo off
setlocal
cd /d "%~dp0"
set "PAGE=%CD%\Live-3D.html"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
 start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%PAGE%"
 exit /b
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
 start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%PAGE%"
 exit /b
)
start "" "%PAGE%"
