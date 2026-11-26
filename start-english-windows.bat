@echo off
rem Min English:在本机起一个小服务并用浏览器打开。没有 Python 时直接打开 min-english.html。
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  start "" "%~dp0min-english.html"
  exit /b
)
start "" http://127.0.0.1:8766/min-english.html
python -m http.server 8766 --bind 127.0.0.1
