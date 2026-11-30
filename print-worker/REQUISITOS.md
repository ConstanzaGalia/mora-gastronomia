# ⚙️ Requisitos del Sistema

## 📋 Qué Necesitás para que Funcione el Sistema de Impresión

---

## ✅ Requisito 1: Node.js (OBLIGATORIO)

### ¿Qué es Node.js?

```
Es el motor que hace funcionar el sistema de impresión.
Sin Node.js, el sistema NO funciona.
```

### ¿Cómo Instalar Node.js?

**Paso 1:** Ir a https://nodejs.org

**Paso 2:** Click en el botón verde **"LTS"** (Long Term Support)

**Paso 3:** Descargar el instalador:
```
node-vXX.X.X-x64.msi (Windows 64-bit)
```

**Paso 4:** Ejecutar el instalador y seguir los pasos:
```
✅ Siguiente
✅ Acepto los términos
✅ Siguiente (ubicación por defecto)
✅ Siguiente (componentes por defecto)
✅ Siguiente
✅ Instalar
✅ Esperar 2-3 minutos
✅ Finalizar
```

**Paso 5:** Verificar que se instaló correctamente:
```
1. Win + R
2. Escribir: cmd
3. Enter
4. Escribir: node -v
5. Debe mostrar: v20.X.X o similar

Si muestra la versión → ✅ Instalado correctamente!
```

### ¿Ya lo tengo instalado?

Para verificar:

```bash
# Abrir CMD (Win + R → cmd → Enter)
node -v

# Resultado:
v20.11.0  → ✅ Ya está instalado!
'node' no se reconoce...  → ❌ Hay que instalarlo
```

### Versión Recomendada:

```
Node.js LTS (Long Term Support)
Versión actual recomendada: v20.x o v22.x

✅ Estable
✅ Probada
✅ Con soporte a largo plazo
```

---

## ✅ Requisito 2: Impresora Térmica

### Tipos Compatibles:

```
✅ Brother QL (QL-820, QL-700, QL-810W, etc.)
✅ Zebra ZD (ZD410, ZD420, ZD620, etc.)
✅ MUNBYN
✅ Epson TM-T20, TM-T88
✅ Genéricas ESC/POS (como la Sch410b)
```

### Conexión:

```
✅ WiFi (Recomendado)
✅ USB (Funciona, pero menos flexible)
```

### Configuración:

```
✅ Conectada a la misma red WiFi que la PC
✅ Con IP asignada (ej: 192.168.1.100)
✅ Encendida y con papel
```

---

## ✅ Requisito 3: Windows

### Sistema Operativo:

```
✅ Windows 10 (cualquier versión)
✅ Windows 11 (cualquier versión)
❓ Windows 8.1 (debería funcionar)
❌ Windows 7 (no recomendado)
```

---

## ✅ Requisito 4: Red Local

### Conectividad:

```
✅ PC conectada a la red (WiFi o cable)
✅ Impresora conectada a la misma red WiFi
✅ Ambas en la misma red local (192.168.X.X o 10.0.X.X)
```

---

## 📦 Resumen de Requisitos

| Requisito | Estado | Observaciones |
|-----------|--------|---------------|
| **Node.js** | ⚠️ OBLIGATORIO | Versión LTS desde nodejs.org |
| **Impresora Térmica** | ⚠️ OBLIGATORIO | WiFi o USB, compatible ESC/POS |
| **Windows 10/11** | ⚠️ OBLIGATORIO | 64-bit recomendado |
| **Red Local** | ⚠️ OBLIGATORIO | PC e impresora en misma red |
| **Papel Térmico** | ⚠️ OBLIGATORIO | 58mm o según impresora |
| **IP de Impresora** | 📝 NECESARIA | Para la configuración |

---

## 🔍 Checklist Pre-Instalación

```
Antes de ejecutar SETUP-COMPLETO.bat, verificar:

□ Node.js instalado
  → Verificar en CMD: node -v

□ Impresora conectada al WiFi
  → Ver ícono WiFi en la impresora

□ Conocer la IP de la impresora
  → Menu → Network → IP Address
  → O ver en el router

□ PC conectada a la misma red
  → Mismo WiFi o misma red

□ Tener papel térmico en la impresora
  → Para probar después de instalar
```

---

## 💾 Espacio en Disco

```
Requerido: ~100 MB

Desglose:
- Node.js: ~50 MB
- Print Worker: ~10 MB
- Dependencias npm: ~40 MB
```

---

## 🌐 Acceso a Internet

```
Necesario solo durante la instalación:

✅ Para descargar Node.js
✅ Para descargar el Print Worker
✅ Para instalar dependencias (npm install)

Una vez instalado:
❌ NO necesita internet para imprimir
✅ Solo necesita red local (WiFi/LAN)
```

---

## 🚀 Próximos Pasos

Una vez que tengas todo lo anterior:

```
1. Descargar Print Worker
   → https://github.com/ConstanzaGalia/mora-gastronomia/archive/refs/heads/main.zip

2. Descomprimir y copiar print-worker a C:\mora\

3. Ejecutar: SETUP-COMPLETO.bat

4. Seguir el wizard

5. ✅ Listo para imprimir!
```

---

## ❓ Preguntas Frecuentes

### ¿Por qué necesito Node.js?

```
El sistema de impresión está programado en JavaScript
y necesita Node.js para funcionar. Es como el motor
que hace andar todo.
```

### ¿Node.js es seguro?

```
✅ Sí, es open source y usado por millones de empresas
✅ Se descarga del sitio oficial: nodejs.org
✅ Es el estándar para aplicaciones JavaScript
```

### ¿Qué pasa si ya tengo Node.js instalado?

```
✅ Perfecto! No hace falta instalarlo de nuevo
✅ El setup va a detectar que ya está
✅ Va a seguir con el resto de la configuración
```

### ¿Funciona en Mac o Linux?

```
✅ Sí, el código funciona en cualquier sistema
✅ Pero los archivos .bat son para Windows
✅ En Mac/Linux hay que ejecutar directamente:
   npm install
   node server-gui.js
```

### ¿Necesito ser administrador?

```
Para instalar Node.js: ✅ Sí
Para usar el sistema: ❌ No
```

---

## 🎯 Orden de Instalación Recomendado

```
1️⃣ Instalar Node.js
   ↓ 5 minutos
   
2️⃣ Verificar instalación (node -v)
   ↓ 10 segundos
   
3️⃣ Descargar Print Worker
   ↓ 1 minuto
   
4️⃣ Configurar con SETUP-COMPLETO.bat
   ↓ 5 minutos
   
5️⃣ Probar impresión
   ↓ 30 segundos

⏱️ TOTAL: ~12 minutos
```

---

## ✅ Todo Listo?

Si cumplís con todos los requisitos arriba:

👉 **Seguir con:** `INSTRUCCIONES-DESCARGA.md`

Si te falta algo:

👉 **Instalar primero lo que falta**
👉 **Después seguir con la instalación**
