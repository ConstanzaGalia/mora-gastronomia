@echo off
title Verificar Estado - Impresora Mora
color 0B

echo.
echo ==========================================
echo   VERIFICAR ESTADO DE IMPRESORA
echo ==========================================
echo.

REM Verificar si el servidor está corriendo
curl -s http://localhost:3001/health >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] El sistema de impresion esta FUNCIONANDO
    echo [OK] Las etiquetas se pueden imprimir desde la web
    echo.
    curl -s http://localhost:3001/health
) else (
    echo [X] El sistema de impresion NO esta corriendo
    echo.
    echo Para iniciar:
    echo   1. Hacer doble click en: ARRANCAR-IMPRESORA.bat
    echo   2. NO cerrar la ventana que se abre
    echo   3. Ya podes imprimir etiquetas desde la web
)

echo.
echo ==========================================
pause
