# 🏷️ Guía para Conectar la Impresora de Etiquetas

## 📋 Antes de Empezar

**Necesitás tener**:
- ✅ La impresora térmica (Sch410b u otra)
- ✅ Un rollo de etiquetas (80mm de ancho)
- ✅ Una computadora conectada a Internet
- ✅ El cable USB de la impresora (o conexión WiFi)

---

## 🔌 PASO 1: Conectar la Impresora Físicamente

### Si es por USB (más fácil):

1. **Enchufar** la impresora a la corriente
2. **Prender** la impresora (botón de encendido)
3. **Conectar** el cable USB de la impresora a la computadora
4. **Esperar** unos segundos mientras Windows/Mac la detecta

✅ **¿Cómo saber si está conectada?**
- Windows: Verás una notificación "Instalando controladores..."
- Mac: No hace nada, pero está lista

### Si es por WiFi:

1. **Enchufar** la impresora a la corriente
2. **Prender** la impresora
3. **Conectar** la impresora a la WiFi desde el panel de la impresora
   - Buscar en el manual cómo conectarla a WiFi
   - Anotar la **dirección IP** que te muestre (ej: 192.168.1.100)

---

## 💻 PASO 2: Instalar Node.js en la Computadora

**¿Qué es Node.js?** Es un programa que necesitamos para que funcione el sistema de impresión.

### Descargar e Instalar:

1. **Ir a**: https://nodejs.org
2. **Descargar** la versión recomendada (botón verde grande)
3. **Instalar** (siguiente, siguiente, instalar)
4. **Reiniciar** la computadora

✅ **Verificar que se instaló**:
1. Abrir "Símbolo del sistema" (Windows) o "Terminal" (Mac)
   - Windows: Buscar "cmd" en el menú inicio
   - Mac: Buscar "Terminal" en Spotlight
2. Escribir: `node --version`
3. Si sale algo como `v20.10.0` → **¡Funciona!** ✅

---

## 📂 PASO 3: Descargar el Código

1. **Ir a**: https://github.com/ConstanzaGalia/mora-gastronomia
2. **Click** en el botón verde "Code"
3. **Click** en "Download ZIP"
4. **Descomprimir** el archivo en algún lugar (ej: Escritorio)

---

## ⚙️ PASO 4: Instalar el Print Worker

1. **Abrir** "Símbolo del sistema" (Windows) o "Terminal" (Mac)

2. **Ir** a la carpeta del código:
   ```bash
   cd Escritorio/mora-gastronomia-main
   cd print-worker
   ```

3. **Instalar** dependencias (esto tarda 1-2 minutos):
   ```bash
   npm install
   ```
   
   Vas a ver que se descargan muchos archivos. Es normal ✅

---

## 🔧 PASO 5: Configurar la Impresora

### 5.1 Abrir el archivo de configuración

1. Ir a la carpeta `print-worker`
2. Abrir el archivo `server.js` con el Bloc de notas
3. Buscar la línea 12 (cerca del principio)

### 5.2 Cambiar la configuración

**Si tu impresora está por USB:**

Cambiar la línea 12 de:
```javascript
interface: 'tcp://192.168.1.100',
```

A:
```javascript
interface: 'usb://printer',
```

**Si tu impresora está por WiFi:**

Cambiar el `192.168.1.100` por la IP que anotaste antes:
```javascript
interface: 'tcp://192.168.1.XXX',  // ← Poner tu IP acá
```

### 5.3 Guardar el archivo

- Archivo → Guardar
- Cerrar el Bloc de notas

---

## 🚀 PASO 6: Iniciar el Sistema

1. En la misma ventana del Símbolo del sistema (donde hiciste `npm install`)

2. Escribir:
   ```bash
   npm start
   ```

3. **Deberías ver esto**:
   ```
   🖨️  ════════════════════════════════════════════════
   🖨️   MORA - Print Worker
   🖨️  ════════════════════════════════════════════════
   🖨️   Server:    http://localhost:3001
   🖨️   Printer:   tcp://192.168.1.100
   🖨️  ════════════════════════════════════════════════
   ✅  Listo para recibir trabajos de impresión
   ```

✅ **Si ves esto → ¡Funciona!**

❌ **Si dice "Error" o "Impresora no conectada"**:
- Verificar que la impresora está prendida
- Verificar el cable USB o la IP de WiFi
- Ver sección de Problemas Comunes al final

---

## 🧪 PASO 7: Probar la Impresora

### Prueba Rápida

1. **Abrir otra ventana** de Símbolo del sistema (dejar la otra abierta)

2. **Escribir**:
   
   **En Windows:**
   ```bash
   curl -X POST http://localhost:3001/test
   ```
   
   **En Mac:**
   ```bash
   curl -X POST http://localhost:3001/test
   ```

3. **¿Salió una etiqueta de prueba?**
   - ✅ **SÍ** → ¡Perfecto! Pasar al siguiente paso
   - ❌ **NO** → Ver sección de Problemas Comunes

---

## 🌐 PASO 8: Usar desde la Web de Mora

Ahora que el print worker funciona, ya podés imprimir desde la página de Mora:

### 8.1 Abrir la web de Mora

1. Ir a la página de Mora (la URL de siempre)
2. **Iniciar sesión**
3. Ir a **"Comensales"**

### 8.2 Imprimir todas las etiquetas del día

1. **Seleccionar** la fecha (ej: Hoy)
2. **Seleccionar** la empresa
3. Vas a ver un botón nuevo: **"🏷️ Imprimir Etiquetas (N)"**
4. **Click** en ese botón
5. **Confirmar** cuando te pregunte
6. **¡Esperá!** Van a empezar a salir las etiquetas 🎉

### 8.3 Imprimir una etiqueta individual

1. En la misma página de Comensales
2. Buscar la persona en la tabla
3. En la columna **"ETIQUETA"** hay un botón **🏷️**
4. **Click** → Sale solo esa etiqueta

---

## 📸 Cómo Se Ve la Etiqueta

```
┌────────────────────────────────┐
│  MORA GASTRONOMÍA              │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                │
│  GARCÍA, MARÍA                 │
│                                │
│  Sector: Administración        │
│  Empresa: Zuliani Hnos.        │
│  Fecha: Lunes 30 de noviembre  │
│  Turno: MAÑANA                 │
│                                │
└────────────────────────────────┘
```

---

## ❓ Problemas Comunes y Soluciones

### Problema 1: "No puedo abrir el Símbolo del sistema"

**Solución (Windows)**:
1. Presionar tecla Windows + R
2. Escribir: `cmd`
3. Enter

**Solución (Mac)**:
1. Cmd + Espacio
2. Escribir: `Terminal`
3. Enter

---

### Problema 2: "npm: command not found"

**Causa**: Node.js no se instaló correctamente

**Solución**:
1. Ir a https://nodejs.org
2. Descargar e instalar de nuevo
3. **Reiniciar** la computadora
4. Intentar de nuevo

---

### Problema 3: "Impresora no conectada"

**Si es USB**:
1. ✅ Verificar que el cable está bien conectado
2. ✅ Verificar que la impresora está prendida
3. ✅ Probar otro puerto USB
4. ✅ Reiniciar la computadora

**Si es WiFi**:
1. ✅ Verificar que la impresora está en la misma red WiFi
2. ✅ Verificar la IP en el panel de la impresora
3. ✅ Hacer ping a la impresora:
   ```bash
   ping 192.168.1.100
   ```
4. ✅ Si no responde, reconectar la impresora a la WiFi

---

### Problema 4: "Sale texto raro en la etiqueta" (cuadraditos o símbolos)

**Solución**:
1. Abrir `print-worker/server.js`
2. Buscar línea 14: `characterSet: 'PC858_EURO',`
3. Probar cambiarlo por:
   - `'PC437_USA'`
   - `'WPC1252'`
   - `'UTF8'`
4. Guardar
5. Cerrar y abrir de nuevo el print worker (`npm start`)
6. Probar de nuevo

---

### Problema 5: "Error al imprimir desde la web"

**Verificar**:
1. ✅ Que el print worker esté corriendo (ventana del cmd abierta)
2. ✅ Que salga la etiqueta de prueba con `curl`
3. ✅ Refrescar la página de Mora (F5)
4. ✅ Mirar en la ventana del print worker si aparece algún error

---

### Problema 6: "Se corta la etiqueta o imprime raro"

**Causa**: Tamaño de etiqueta incorrecto

**Solución**:
1. Verificar que las etiquetas sean de **80mm de ancho**
2. Configurar el tamaño en la impresora (ver manual)
3. Algunos modelos tienen un botón para configurar el tamaño

---

## 🔄 Para Usar Todos los Días

### Al Empezar el Día:

1. **Prender** la impresora
2. **Prender** la computadora
3. **Abrir** Símbolo del sistema
4. **Ir** a la carpeta:
   ```bash
   cd Escritorio/mora-gastronomia-main/print-worker
   ```
5. **Iniciar**:
   ```bash
   npm start
   ```
6. **Dejar abierta** esa ventana todo el día
7. **Usar** la web normalmente

### Al Terminar el Día:

1. **Cerrar** la ventana del print worker (X)
2. **Apagar** la impresora
3. Listo ✅

---

## 💡 Consejos

✅ **Dejar la ventana del print worker abierta** mientras se use
✅ **No cerrar** la ventana del Símbolo del sistema
✅ **Verificar** que haya papel en la impresora antes de imprimir
✅ **Tener** rollos de etiquetas extra
✅ **Si hay error**, mirar qué dice en la ventana del print worker

---

## 📞 Si Necesitás Ayuda

1. **Mirar** la ventana del print worker para ver el error exacto
2. **Tomar** una captura de pantalla del error
3. **Contactar** a soporte con la captura

---

## ✅ Checklist Final

Antes de considerar que funciona todo, verificar:

- [ ] Node.js instalado (versión se ve con `node --version`)
- [ ] Impresora prendida y conectada
- [ ] Print worker instalado (`npm install` corrió OK)
- [ ] Configuración de impresora correcta (IP o USB)
- [ ] Print worker corriendo (`npm start` sin errores)
- [ ] Etiqueta de prueba sale (`curl -X POST http://localhost:3001/test`)
- [ ] Desde la web aparece el botón "Imprimir Etiquetas"
- [ ] Al hacer click, salen las etiquetas
- [ ] Las etiquetas se ven bien (texto legible, datos correctos)

---

## 🎉 ¡Listo!

Si llegaste acá y todo funciona: **¡Felicitaciones!** 🎊

Ahora podés imprimir las etiquetas de las viandas automáticamente todos los días.

---

**Versión**: 1.0
**Fecha**: 30 de noviembre de 2026
**Contacto**: Soporte técnico de Mora
