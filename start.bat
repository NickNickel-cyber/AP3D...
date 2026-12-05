@echo off
REM Double-click this file to run Lucid. Keep this window open while using the site.
cd /d "%~dp0"
echo.
echo   Lucid is running at:  http://localhost:5173
echo   (Close this window to stop it.)
echo.
start "" "http://localhost:5173"
python -m http.server 5173 --bind 127.0.0.1
if errorlevel 1 (
  echo.
  echo   Could not start the server. Is Python installed, or is port 5173 already in use?
  echo   You can also just double-click index.html to open the site without a server.
  pause
)
