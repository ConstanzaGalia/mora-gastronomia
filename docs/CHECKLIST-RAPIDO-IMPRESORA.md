# ✅ Checklist Rápido - Impresora de Etiquetas

## 🎯 Guía Ultra-Rápida (5 Minutos)

### 1️⃣ Conectar Impresora
```
□ Enchufar a la corriente
□ Prender la impresora
□ Conectar cable USB a la computadora
   (o conectar a WiFi y anotar IP)
```

### 2️⃣ Instalar Node.js
```
□ Ir a: https://nodejs.org
□ Descargar e instalar
□ Reiniciar computadora
□ Verificar: abrir cmd y escribir: node --version
```

### 3️⃣ Descargar Código
```
□ Ir a: https://github.com/ConstanzaGalia/mora-gastronomia
□ Click en "Code" → "Download ZIP"
□ Descomprimir en Escritorio
```

### 4️⃣ Instalar Print Worker
```
Abrir cmd y escribir:
□ cd Escritorio/mora-gastronomia-main/print-worker
□ npm install
□ Esperar que termine (1-2 min)
```

### 5️⃣ Configurar Impresora
```
□ Abrir: print-worker/server.js con Bloc de notas
□ Línea 12: Cambiar IP o poner USB
   
   Por USB: interface: 'usb://printer',
   Por WiFi: interface: 'tcp://192.168.1.XXX',
   
□ Guardar y cerrar
```

### 6️⃣ Probar
```
Abrir cmd y escribir:
□ cd Escritorio/mora-gastronomia-main/print-worker
□ npm start
□ Dejar abierta esa ventana

Abrir OTRA ventana de cmd:
□ curl -X POST http://localhost:3001/test
□ ¿Salió etiqueta? ✅ ¡Funciona!
```

### 7️⃣ Usar en la Web
```
□ Ir a la web de Mora
□ Ir a Comensales
□ Seleccionar fecha y empresa
□ Click en "🏷️ Imprimir Etiquetas"
□ ¡Listo! 🎉
```

---

## ⚠️ Si Algo Falla

**"npm command not found"**
→ Reinstalar Node.js y reiniciar

**"Impresora no conectada"**
→ Verificar cable USB o IP de WiFi

**"Error en la web"**
→ Verificar que el print worker esté corriendo

---

## 📱 Para Enviar por WhatsApp

Podés copiar este mensaje y enviarlo:

```
Hola! Para conectar la impresora de etiquetas:

1. Instalar Node.js de https://nodejs.org
2. Descargar código de https://github.com/ConstanzaGalia/mora-gastronomia
3. Abrir cmd y hacer:
   cd Escritorio/mora-gastronomia-main/print-worker
   npm install
4. Configurar IP en server.js (línea 12)
5. Iniciar con: npm start
6. Probar con: curl -X POST http://localhost:3001/test

Cualquier cosa escribime!
```

---

## 🎥 Video Tutorial

**Si necesitás hacer un video**, grabar estos pasos:

1. Mostrar cómo descargar Node.js
2. Mostrar cómo descargar el código de GitHub
3. Mostrar cómo abrir cmd
4. Mostrar cómo hacer `npm install`
5. Mostrar cómo editar `server.js`
6. Mostrar cómo hacer `npm start`
7. Mostrar cómo probar con curl
8. Mostrar cómo usar desde la web

Duración ideal: 5-7 minutos

---

**Fecha**: 30 de noviembre de 2026
