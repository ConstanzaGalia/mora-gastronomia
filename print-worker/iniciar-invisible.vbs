Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Obtener la ruta del script
scriptPath = fso.GetParentFolderName(WScript.ScriptFullName)

' Cambiar al directorio del script
WshShell.CurrentDirectory = scriptPath

' Ejecutar el servidor en segundo plano (sin ventana)
WshShell.Run "cmd /c node server-gui.js > impresora.log 2>&1", 0, False

' Mostrar mensaje de confirmación (opcional)
WScript.Sleep 2000
WshShell.Popup "Sistema de impresión iniciado" & vbCrLf & vbCrLf & "Las etiquetas ya se pueden imprimir desde la web.", 3, "Mora Gastronomía", 64
