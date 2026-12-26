@echo off
rem Preview server: double-click. Close this window to stop.
start "" http://localhost:8123/index.html
bun "%~dp0..\..\tools\design.ts" serve
