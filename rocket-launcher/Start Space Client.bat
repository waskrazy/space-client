@echo off
setlocal
title Space Client
cd /d "%~dp0"
if not exist "src\server.js" goto notextracted
rem The installer brings its own Node.js along
set "NODE=%~dp0..\node\node.exe"
if exist "%NODE%" goto run
set "NODE=node"
where node >nul 2>nul
if errorlevel 1 goto portable
node -e "const v=process.versions.node.split('.');process.exit(v[0]*100+ +v[1]>=2213?0:1)" >nul 2>nul
if errorlevel 1 goto portable
goto run

:notextracted
echo Space Client is still inside the zip file.
echo Right-click the zip, choose "Extract All", then open the extracted folder.
pause
exit /b 1

:portable
set "NODE=%LOCALAPPDATA%\SpaceClient\node\node.exe"
if exist "%NODE%" goto run
echo First start: downloading Node.js from nodejs.org (about 80 MB, one time only)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0src\get-node.ps1"
if exist "%NODE%" goto run
echo.
echo The download did not work. Check your internet connection and try again,
echo or install Node.js yourself from https://nodejs.org and start Space Client again.
pause
exit /b 1

:run
"%NODE%" src\server.js %*
if errorlevel 1 pause
