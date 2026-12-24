@echo off
rem Preview server: double-click. Close this window to stop.
start "" http://localhost:8123/index.html
python -m http.server 8123 --bind 127.0.0.1 --directory "%~dp0."
