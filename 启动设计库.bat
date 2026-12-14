@echo off
cd /d "%~dp0"
set "PATH=C:\Users\Administrator\AppData\Local\hermes\node;%PATH%"
echo Starting MotionVault on http://127.0.0.1:5188 ...
start "" "http://127.0.0.1:5188/"
node server.mjs
pause
