@echo off
echo.
echo ================================================================
echo   MORA - Prueba de Impresora
echo ================================================================
echo.
echo Enviando etiqueta de prueba...
echo.

curl -X POST http://localhost:3001/test

echo.
echo.
echo ¿Salio una etiqueta de la impresora?
echo.
echo SI  = Todo funciona correctamente!
echo NO  = Revisar que el print worker este corriendo
echo.
echo ================================================================
echo.

pause
