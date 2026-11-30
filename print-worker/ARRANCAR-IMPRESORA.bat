@echo off
title Mora - Impresora de Etiquetas
color 0A

echo.
echo ==========================================
echo   MORA GASTRONOMIA - IMPRESORA ETIQUETAS
echo ==========================================
echo.
echo [*] Iniciando sistema de impresion...
echo.

REM Ir a la carpeta del print worker
cd /d "%~dp0"

REM Verificar si Node.js está instalado
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js no esta instalado
    echo.
    echo Por favor ejecutar primero: INSTALAR.bat
    echo.
    pause
    exit /b 1
)

REM Verificar si las dependencias están instaladas
if not exist "node_modules" (
    echo [*] Primera vez - Instalando dependencias...
    echo     (Esto solo pasa la primera vez, espera un momento)
    echo.
    call npm install
    echo.
    echo [OK] Dependencias instaladas!
    echo.
)

echo [OK] Iniciando servidor de impresion...
echo.
echo ==========================================
echo   SERVIDOR LISTO - NO CERRAR ESTA VENTANA
echo ==========================================
echo.
echo [i] El sistema de impresion esta funcionando
echo [i] Las etiquetas se pueden imprimir desde la web
echo [i] Para detener: cerrar esta ventana
echo.
echo ==========================================
echo.

REM Abrir página de estado en el navegador (en segundo plano)
start "" "status.html"

echo [*] Abriendo panel de control en el navegador...
echo.
timeout /t 2 /nobreak >nul

REM Iniciar el servidor
node server-gui.js
