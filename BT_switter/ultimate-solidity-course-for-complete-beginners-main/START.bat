@echo off
cd /d "%~dp0"
title Solidity Demo
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js and try again.
  pause
  exit /b 1
)
if not exist "node_modules\solc\index.js" (
  echo Installing dependencies...
  call npm.cmd ci
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)
echo Starting Solidity demo...
echo Keep this window open while using the demo.
echo Press Ctrl+C or close this window to stop.
node web-demo.cjs --open
if errorlevel 1 (
  echo.
  echo Demo could not start. Check the message above.
  echo If port 3000 is in use, close the previous demo window first.
  pause
)
