@echo off
title BIBBLE Dev Launcher
color 0B

:MENU
cls
echo.
echo  =====================================
echo           BIBBLE DEV LAUNCHER
echo  =====================================
echo.
echo   [1] Start Frontend
echo   [2] Start Backend
echo   [3] Start Both
echo   [4] Exit
echo.
set /p choice="Choose an option: "

if "%choice%"=="1" goto FRONTEND
if "%choice%"=="2" goto BACKEND
if "%choice%"=="3" goto BOTH
if "%choice%"=="4" goto EXIT

echo.
echo Invalid choice!
pause
goto MENU

:FRONTEND
start "BIBBLE Frontend" %SystemRoot%\System32\cmd.exe /k "cd /d D:\bibble\BIBBLE\frontend && npm run dev"
goto MENU

:BACKEND
start "BIBBLE Backend" %SystemRoot%\System32\cmd.exe /k "cd /d D:\bibble\BIBBLE\backend && .venv\Scripts\activate && uvicorn app.main:app --reload"
goto MENU

:BOTH
start "BIBBLE Frontend" %SystemRoot%\System32\cmd.exe /k "cd /d D:\bibble\BIBBLE\frontend && npm run dev"
start "BIBBLE Backend" %SystemRoot%\System32\cmd.exe /k "cd /d D:\bibble\BIBBLE\backend && .venv\Scripts\activate && uvicorn app.main:app --reload"
goto MENU

:EXIT
exit