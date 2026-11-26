@echo off
rem Min Svenska - Windows launcher (double-click).
rem Opens the site from a local web server so the browser keeps your data under one address (http://localhost:8765).
rem Needs Python 3 (https://www.python.org/downloads/). If Python is missing, opens index.html directly instead.
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  echo Starting Min Svenska at http://localhost:8765/  - close this window to stop.
  start "" "http://localhost:8765/index.html#category/ms-dash"
  python -m http.server 8765 --bind 127.0.0.1
) else (
  echo Python not found - opening index.html directly. Your data will be stored under the file:// address.
  start "" "%~dp0index.html"
  pause
)
