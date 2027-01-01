@echo off
setlocal
cd /d "%~dp0blood" || exit /b 1
for /f "tokens=2 delims==" %%v in ('findstr /b "VERSION=" "%~dp0.toolchain"') do set "BLOOD_VERSION=%%v"
for /f "tokens=3 delims=." %%p in ("%BLOOD_VERSION%") do set "BLOOD_SDK=%~dp0build\toolchain%%p\bin"
if exist "%BLOOD_SDK%\blood.exe" set "PATH=%BLOOD_SDK%;%PATH%"
blood --version | findstr /b /l /c:"blood %BLOOD_VERSION% " >nul || (echo VIDA requires Blood %BLOOD_VERSION% >&2 & exit /b 1)
blood run --slot vd --frozen vida.vd.main -- %*
exit /b %errorlevel%
