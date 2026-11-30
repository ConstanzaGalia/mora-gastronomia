# 🚀 Guía de Inicio Fácil - Sistema de Impresión

## 📋 Opciones para Iniciar el Sistema

---

## ✅ OPCIÓN 1: Icono en el Escritorio (MÁS FÁCIL)

### Paso 1: Crear el Acceso Directo

1. **Click derecho** en el escritorio
2. Seleccionar: `Nuevo → Acceso directo`
3. En "Ubicación", pegar:
   ```
   C:\mora\print-worker\ARRANCAR-IMPRESORA.bat
   ```
   *(Ajustar la ruta donde guardaste la carpeta)*
4. Click en `Siguiente`
5. Nombre: **Impresora Mora**
6. Click en `Finalizar`

### Paso 2: Usar el Acceso Directo

```
📌 Cada día, antes de imprimir:
   1. Doble click en "Impresora Mora"
   2. Se abre una ventana negra → ¡NO CERRARLA!
   3. Esperar mensaje: "SERVIDOR LISTO"
   4. ✅ Ya podés imprimir desde la web

⚠️  IMPORTANTE: NO cerrar la ventana negra
    Si la cerrás, no se van a poder imprimir etiquetas
```

### Paso 3: Verificar que Funciona

1. Doble click en: **VERIFICAR-IMPRESORA.bat**
2. Si dice "FUNCIONANDO" → ✅ Todo bien
3. Si dice "NO está corriendo" → Volver al Paso 2

---

## 🔄 OPCIÓN 2: Inicio Automático con Windows (MEJOR)

### Para que arranque solo cuando encienden la PC:

#### Método A: Carpeta de Inicio

1. Presionar `Win + R`
2. Escribir: `shell:startup`
3. Presionar `Enter`
4. Se abre una carpeta
5. **Arrastrar** el archivo `ARRANCAR-IMPRESORA.bat` a esa carpeta
6. Cuando se pregunte, elegir: **Crear acceso directo aquí**

✅ Listo! La próxima vez que se inicie Windows, el sistema de impresión arranca automáticamente.

#### Método B: Inicio Invisible (Sin Ventana)

1. Presionar `Win + R`
2. Escribir: `shell:startup`
3. Presionar `Enter`
4. Crear un acceso directo a: `iniciar-invisible.vbs`
5. Renombrarlo: **Mora Impresora**

✅ Arranca en segundo plano sin mostrar ventanas.

---

## 👁️ OPCIÓN 3: Verificar si Está Corriendo

### Desde cualquier momento:

1. Abrir navegador (Chrome, Edge, etc.)
2. Ir a: `http://localhost:3001/health`
3. Si aparece texto → ✅ Funciona
4. Si dice "No se puede acceder" → ❌ No está corriendo

---

## 🛑 Cómo Detener el Sistema

### Si lo iniciaste con la ventana visible:
```
→ Simplemente cerrar la ventana negra
```

### Si lo iniciaste invisible:
```
1. Presionar Ctrl + Shift + Esc (Administrador de tareas)
2. Buscar: "node.exe" o "Node.js"
3. Click derecho → Finalizar tarea
```

---

## 🔧 Configurar IP de la Impresora

### Primera Configuración:

1. Abrir: `print-worker/server-gui.js`
2. Buscar la línea 23:
   ```javascript
   interface: 'tcp://192.168.1.100',
   ```
3. Cambiar `192.168.1.100` por la IP de tu impresora
4. Guardar
5. Reiniciar el sistema (cerrar y volver a abrir)

### O Crear archivo de configuración:

Crear: `print-worker/printer-config.json`

```json
{
  "type": "EPSON",
  "interface": "tcp://192.168.1.100",
  "characterSet": "PC858_EURO"
}
```

Cambiar `192.168.1.100` por tu IP real.

---

## 📱 Checklist Diario

```
Antes de imprimir etiquetas:

□ Impresora conectada a la corriente ✅
□ Impresora encendida ✅
□ Tiene papel ✅
□ Sistema de impresión corriendo ✅
  (ventana negra abierta O iniciado invisible)
□ Verificar en: http://localhost:3001/health ✅
```

---

## ❓ Preguntas Frecuentes

### ¿Tengo que hacer esto cada día?

**Con Inicio Manual**: Sí, cada vez que se reinicia la PC
**Con Inicio Automático**: No, arranca solo con Windows

### ¿Puedo cerrar la ventana negra?

❌ No! Si la cerrás, no se van a poder imprimir etiquetas.
Minimizala si molesta, pero no la cierres.

### ¿Qué pasa si reinicio la PC?

**Con Inicio Manual**: Tenés que volver a hacer doble click en "Impresora Mora"
**Con Inicio Automático**: Arranca solo, no hacer nada

### ¿Cómo sé si está funcionando?

Verificar en: http://localhost:3001/health
O ejecutar: **VERIFICAR-IMPRESORA.bat**

### ¿Funciona desde cualquier computadora?

No. El sistema debe estar corriendo en **la computadora conectada a la red local** donde está la impresora.

---

## 🎯 Resumen Ultra-Rápido

### Setup inicial (una sola vez):
```
1. Descargar carpeta print-worker
2. Ejecutar: INSTALAR.bat
3. Configurar IP en server-gui.js línea 23
4. Crear acceso directo en escritorio
5. (Opcional) Poner en inicio automático
```

### Uso diario:
```
1. Doble click en "Impresora Mora"
2. ¡Listo! Ya podés imprimir
```

---

## 📞 Soporte

Si algo no funciona:

1. Verificar que Node.js esté instalado
2. Verificar IP de la impresora
3. Verificar que la impresora esté en la misma red WiFi
4. Ejecutar: **PROBAR.bat** para test de conexión
5. Ver logs en: `impresora.log`

---

## ✅ RECOMENDACIÓN FINAL

**Para Mora**: Usar **OPCIÓN 2** (Inicio Automático)

✅ Se prende la PC → Sistema listo
✅ No hay que acordarse de nada
✅ Funciona en segundo plano
✅ Siempre disponible para imprimir

```
Una sola vez:
1. Instalar (INSTALAR.bat)
2. Configurar IP
3. Poner en shell:startup
4. ¡Olvidarse! Ya funciona automático
```
