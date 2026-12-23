@echo off
rem Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
rem Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
rem AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

title Smart Quiz
if not exist "%~dp0windows\install.ps1" goto notextracted
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Minimized -File "%~dp0windows\install.ps1"
exit /b %errorlevel%

:notextracted
chcp 65001 >nul
echo.
echo   Extract the ZIP first: right-click it, choose Extract All, then open Install.bat from the new folder.
echo.
echo   فك ضغط الملف أول: كلك يمين عليه، اختر استخراج الكل، ثم افتح Install.bat من المجلد الجديد.
echo.
pause
exit /b 1
