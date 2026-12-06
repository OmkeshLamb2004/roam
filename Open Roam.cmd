@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\vite\bin\vite.js" (
  echo Setting up Roam from the package lockfile...
  call npm.cmd ci
  if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto failed
)
echo Opening Roam. Keep this window open while using the app.
call npm.cmd run preview -- --host 127.0.0.1 --port 4187 --strictPort --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo Roam could not start. Read the message above or see README.md.
pause
exit /b 1
