@echo off
setlocal
cd /d "%~dp0blood" || exit /b 1
blood run --slot vd --frozen vida.vd.main -- %*
exit /b %errorlevel%
