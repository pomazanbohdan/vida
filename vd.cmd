@echo off
setlocal
cd /d "%~dp0blood" || exit /b 1
if exist "%~dp0build\toolchain28\bin\blood.exe" set "PATH=%~dp0build\toolchain28\bin;%PATH%"
blood --version | findstr /b /l /c:"blood 0.0.28 " >nul || (echo VIDA requires Blood 0.0.28 >&2 & exit /b 1)
blood run --slot vd --frozen vida.vd.main -- %*
exit /b %errorlevel%
