@echo off
title Setup Completo - Mora Impresora
color 0E

echo.
echo ==========================================
echo   MORA GASTRONOMIA - SETUP COMPLETO
echo ==========================================
echo.
echo [*] Este proceso va a:
echo     1. Instalar dependencias
echo     2. Configurar IP de la impresora
echo     3. Crear acceso directo en el escritorio
echo     4. (Opcional) Configurar inicio automatico
echo.
pause
echo.

REM Ir a la carpeta del script
cd /d "%~dp0"
set PRINT_WORKER_DIR=%cd%

echo [1/5] Verificando Node.js...
echo.
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    color 0C
    echo.
    echo ==========================================
    echo   [ERROR] NODE.JS NO ESTA INSTALADO
    echo ==========================================
    echo.
    echo Node.js es necesario para que funcione el sistema.
    echo.
    echo [*] Pasos para instalar:
    echo.
    echo     1. Ir a: https://nodejs.org
    echo     2. Click en el boton verde "LTS"
    echo     3. Descargar el instalador
    echo     4. Ejecutar e instalar (siguiente, siguiente...)
    echo     5. Reiniciar esta ventana
    echo     6. Volver a ejecutar SETUP-COMPLETO.bat
    echo.
    echo ==========================================
    echo.
    echo Queres abrir la pagina de descarga ahora?
    echo.
    choice /C SN /M "Abrir nodejs.org"
    if errorlevel 1 if not errorlevel 2 (
        start https://nodejs.org
        echo.
        echo [*] Se abrio el navegador
        echo [*] Despues de instalar, volver a ejecutar este setup
        echo.
    )
    pause
    exit /b 1
)
color 0A

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js instalado: %NODE_VERSION%
echo.

echo [2/5] Instalando dependencias...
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

echo [3/5] Configurar IP de la impresora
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

echo [4/5] Crear acceso directo en el escritorio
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

echo [5/5] Inicio automatico (Opcional)
echo.
echo Queres que el sistema arranque automaticamente con Windows?
echo   - SI: El sistema siempre va a estar listo
echo   - NO: Vas a tener que hacer doble click cada dia
echo.
choice /C SN /M "Configurar inicio automatico"

if errorlevel 2 goto skip_startup
if errorlevel 1 goto configure_startup

:configure_startup
echo.
echo [*] Configurando inicio automatico...

REM Copiar el BAT a la carpeta de inicio
set STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup

REM Crear script VBS para el acceso directo en Startup
echo Set oWS = WScript.CreateObject("WScript.Shell") > CreateStartup.vbs
echo sLinkFile = "%STARTUP_FOLDER%\Impresora Mora.lnk" >> CreateStartup.vbs
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> CreateStartup.vbs
echo oLink.TargetPath = "%PRINT_WORKER_DIR%\ARRANCAR-IMPRESORA.bat" >> CreateStartup.vbs
echo oLink.WorkingDirectory = "%PRINT_WORKER_DIR%" >> CreateStartup.vbs
echo oLink.Description = "Sistema de impresion de etiquetas - Mora Gastronomia" >> CreateStartup.vbs
echo oLink.Save >> CreateStartup.vbs

cscript //nologo CreateStartup.vbs
del CreateStartup.vbs

echo [OK] Inicio automatico configurado!
echo      El sistema va a arrancar con Windows
echo.
goto test_printer

:skip_startup
echo.
echo [OK] Inicio automatico omitido
echo      Vas a tener que hacer doble click en "Impresora Mora" cada dia
echo.

:test_printer
echo.
echo ==========================================
echo   SETUP COMPLETO!
echo ==========================================
echo.
echo [OK] Todo configurado correctamente!
echo.
echo Resumen:
echo   - Acceso directo en el escritorio: "Impresora Mora"
echo   - IP de la impresora: %PRINTER_IP%
echo   - Inicio automatico: %STARTUP_STATUS%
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
