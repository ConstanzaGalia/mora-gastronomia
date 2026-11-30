# 🔧 Setup Manual - Sin Scripts Automáticos

## Si SETUP-COMPLETO.bat no funciona, seguí estos pasos manualmente:

---

## 📋 Paso 1: Verificar Node.js

```bash
# Abrir CMD (Win + R → cmd → Enter)
node -v

# Debe mostrar algo como:
v20.11.0

# Si funciona → ✅ Continuar
# Si no funciona → ❌ Instalar/reinstalar Node.js
```

---

## 📂 Paso 2: Ir a la Carpeta

```bash
# En CMD, ir a donde está print-worker:
cd C:\mora\print-worker

# O donde hayas puesto la carpeta
```

---

## 📦 Paso 3: Instalar Dependencias

```bash
npm install
```

**Esperar 1-2 minutos.** Va a descargar e instalar todo lo necesario.

**Resultado esperado:**
```
added 50 packages, and audited 51 packages in 45s

found 0 vulnerabilities
```

---

## ⚙️ Paso 4: Crear Configuración de Impresora

Crear el archivo: `printer-config.json`

**Ubicación:** `C:\mora\print-worker\printer-config.json`

**Contenido:**
```json
{
  "type": "EPSON",
  "interface": "tcp://192.168.1.100",
  "characterSet": "PC858_EURO"
}
```

**⚠️ IMPORTANTE:** Cambiar `192.168.1.100` por la IP real de tu impresora.

### Tipos de Impresora:

Si no es Epson, cambiar `"type"`:

```json
"EPSON"    → Para Epson, MUNBYN, genéricas ESC/POS
"BROTHER"  → Para Brother QL
"ZEBRA"    → Para Zebra ZD/ZT
```

---

## 🖥️ Paso 5: Crear Acceso Directo en Escritorio

### Opción A: Manualmente

```
1. Click derecho en el escritorio
2. Nuevo → Acceso directo
3. Ubicación: C:\mora\print-worker\ARRANCAR-IMPRESORA.bat
4. Nombre: Impresora Mora
5. Finalizar
```

### Opción B: Con CMD

```bash
# Desde CMD en la carpeta print-worker:
powershell "$s=(New-Object -COM WScript.Shell).CreateShortcut('%userprofile%\Desktop\Impresora Mora.lnk');$s.TargetPath='%cd%\ARRANCAR-IMPRESORA.bat';$s.WorkingDirectory='%cd%';$s.Save()"
```

---

## 🧪 Paso 6: Probar

### Test Rápido:

```bash
# Desde CMD en la carpeta print-worker:
node server-gui.js
```

**Debe mostrar:**
```
==========================================
  MORA GASTRONOMIA - IMPRESORA ETIQUETAS
==========================================

[OK] Servidor de impresion iniciado
[OK] Puerto: 3001
[OK] IP Impresora: tcp://192.168.1.100

==========================================
  SISTEMA LISTO - NO CERRAR ESTA VENTANA
==========================================
```

**Si muestra eso → ✅ Funciona!**

Presionar `Ctrl + C` para detener.

---

## 🖨️ Paso 7: Test de Impresión

Con el servidor corriendo (paso anterior):

```bash
# Abrir OTRA ventana CMD
# Ir a la carpeta:
cd C:\mora\print-worker

# Ejecutar:
curl -X POST http://localhost:3001/test -H "Content-Type: application/json"
```

**Debe imprimir una etiqueta de prueba.**

---

## ✅ Paso 8: Usar

Una vez que todo funciona:

```
1. Doble click en: "Impresora Mora" (escritorio)
2. NO cerrar la ventana
3. Ir a la web y usar el botón de impresión
```

---

## 🔄 Inicio Automático (Opcional)

Para que arranque con Windows:

```
1. Win + R
2. Escribir: shell:startup
3. Enter
4. Crear acceso directo a:
   C:\mora\print-worker\ARRANCAR-IMPRESORA.bat
5. Pegar el acceso directo en la carpeta que se abrió
```

---

## ❓ Troubleshooting

### No encuentra npm

```bash
# Si npm no funciona, verificar:
npm -v

# Si da error, reinstalar Node.js
```

### Error al instalar dependencias

```bash
# Limpiar cache:
npm cache clean --force

# Volver a intentar:
npm install
```

### Error "Cannot find module"

```bash
# Reinstalar dependencias:
rm -rf node_modules
npm install
```

### La impresora no responde

```bash
# Verificar IP:
ping 192.168.1.100

# Debe responder
# Si no responde → Verificar IP/red
```

---

## 📁 Estructura Final

Cuando termines, deberías tener:

```
C:\mora\print-worker\
├── node_modules\           ← Creado por npm install
├── printer-config.json     ← Creado manualmente
├── package.json
├── server.js
├── server-gui.js
├── ARRANCAR-IMPRESORA.bat
├── VERIFICAR-IMPRESORA.bat
├── status.html
└── ... (resto de archivos)
```

---

## 🎯 Checklist Final

```
□ Node.js instalado y funciona (node -v)
□ npm install ejecutado sin errores
□ printer-config.json creado con IP correcta
□ Acceso directo en escritorio
□ node server-gui.js funciona
□ Test de impresión exitoso
□ ✅ Listo para usar!
```

---

## ✅ Resumen Comandos

```bash
# Todo en 5 comandos:

cd C:\mora\print-worker
npm install
# (crear printer-config.json manualmente)
node server-gui.js
# (probar que funciona)
# Ctrl+C para detener
# Listo!
```

---

**Si seguís teniendo problemas, avisame exactamente qué error te muestra y en qué paso.**
