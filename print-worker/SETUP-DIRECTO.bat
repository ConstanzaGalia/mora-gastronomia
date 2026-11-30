@echo off
title Setup Directo - Mora Impresora (Sin Verificar Node.js)
color 0E

echo.
echo ==========================================
echo   MORA GASTRONOMIA - SETUP DIRECTO
echo ==========================================
echo.
echo [*] Este setup asume que Node.js YA esta instalado
echo [*] Saltea la verificacion de Node.js
echo.
pause
echo.

REM Ir a la carpeta del script
cd /d "%~dp0"
set PRINT_WORKER_DIR=%cd%

echo [1/4] Probando Node.js directamente...
echo.

REM Intentar obtener la versión
node -v >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    color 0C
    echo [ERROR] Node.js no funciona en este entorno
    echo.
    echo Opciones:
    echo   1. Reiniciar la PC y volver a intentar
    echo   2. Ejecutar este .bat desde CMD:
    echo      - Abrir CMD (Win + R, cmd, Enter)
    echo      - cd %PRINT_WORKER_DIR%
    echo      - SETUP-DIRECTO.bat
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js encontrado: %NODE_VERSION%
echo.

echo [2/4] Instalando dependencias...
echo     (Esto puede tardar 1-2 minutos)
echo.
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Fallo la instalacion
    pause
    exit /b 1
)
echo.
echo [OK] Dependencias instaladas!
echo.

echo [3/4] Configurar IP de la impresora
echo.
set /p PRINTER_IP="Ingresa la IP de la impresora (ej: 192.168.1.100): "

REM Crear archivo de configuración
echo { > printer-config.json
echo   "type": "EPSON", >> printer-config.json
echo   "interface": "tcp://%PRINTER_IP%", >> printer-config.json
echo   "characterSet": "PC858_EURO" >> printer-config.json
echo } >> printer-config.json

echo.
echo [OK] Configuracion guardada: tcp://%PRINTER_IP%
echo.

echo [4/4] Crear acceso directo en el escritorio
echo.

REM Crear script VBS para el acceso directo
echo Set oWS = WScript.CreateObject("WScript.Shell") > CreateShortcut.vbs
echo sLinkFile = oWS.SpecialFolders("Desktop") ^& "\Impresora Mora.lnk" >> CreateShortcut.vbs
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> CreateShortcut.vbs
echo oLink.TargetPath = "%PRINT_WORKER_DIR%\ARRANCAR-IMPRESORA.bat" >> CreateShortcut.vbs
echo oLink.WorkingDirectory = "%PRINT_WORKER_DIR%" >> CreateShortcut.vbs
echo oLink.Description = "Sistema de impresion de etiquetas - Mora Gastronomia" >> CreateShortcut.vbs
echo oLink.Save >> CreateShortcut.vbs

REM Ejecutar el script VBS
cscript //nologo CreateShortcut.vbs
del CreateShortcut.vbs

echo [OK] Acceso directo creado en el escritorio: "Impresora Mora"
echo.

echo.
echo ==========================================
echo   SETUP COMPLETO!
echo ==========================================
echo.
echo [OK] Todo configurado correctamente!
echo.
echo Resumen:
echo   - Node.js: %NODE_VERSION%
echo   - IP de la impresora: %PRINTER_IP%
echo   - Acceso directo: Escritorio\Impresora Mora
echo.
echo Queres probar la impresora ahora?
echo.
choice /C SN /M "Imprimir etiqueta de prueba"

if errorlevel 2 goto finish
if errorlevel 1 goto test_now

:test_now
echo.
echo [*] Iniciando servidor de impresion...
echo.
start /min node server-gui.js
timeout /t 3 /nobreak >nul

echo [*] Enviando prueba...
echo.
curl -X POST http://localhost:3001/test -H "Content-Type: application/json" 2>nul

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] Prueba enviada!
    echo      Verifica que haya salido una etiqueta de la impresora
) else (
    echo.
    echo [!] No se pudo conectar con la impresora
    echo     Verifica:
    echo       1. Que la impresora este encendida
    echo       2. Que la IP sea correcta: %PRINTER_IP%
    echo       3. Que este conectada al WiFi
)
echo.
pause

REM Detener el servidor de prueba
taskkill /f /im node.exe >nul 2>nul

:finish
echo.
echo ==========================================
echo   INSTRUCCIONES DE USO
echo ==========================================
echo.
echo Para imprimir etiquetas:
echo.
echo   1. Hacer doble click en: "Impresora Mora" (en el escritorio)
echo   2. NO cerrar la ventana que se abre
echo   3. Ir a la web y hacer click en el boton de imprimir
echo.
echo Archivos utiles:
echo   - VERIFICAR-IMPRESORA.bat: Ver si esta funcionando
echo   - status.html: Panel de control visual
echo   - INSTRUCCIONES-SIMPLES.md: Guia completa
echo.
echo ==========================================
echo.
pause
