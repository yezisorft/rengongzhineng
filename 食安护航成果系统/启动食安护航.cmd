@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0tools\start-demo.ps1" %*
if errorlevel 1 (
    echo The demo stopped. Check the messages above.
    pause
    exit /b 1
)
endlocal
