# 📥 Cómo Descargar e Instalar el Sistema de Impresión

## Hola! Acá están las instrucciones para configurar la impresora de etiquetas.

---

## ⚠️ REQUISITO PREVIO: Node.js

**Antes que nada, necesitás tener instalado Node.js**

### ¿Ya lo tenés instalado?

Para verificar:
1. Presionar: **Win + R**
2. Escribir: **cmd**
3. Presionar: **Enter**
4. Escribir: **node -v**
5. Presionar: **Enter**

**Resultado:**
- ✅ Si muestra algo como `v20.11.0` → **Ya está instalado, seguir al Paso 1**
- ❌ Si dice error o no reconoce el comando → **Instalar Node.js primero**

### Instalar Node.js:

1. **Ir a:** https://nodejs.org

2. **Click en:** Botón verde "LTS" (versión recomendada)

3. **Descargar** el instalador (node-vXX.X.X-x64.msi)

4. **Ejecutar** el instalador

5. **Click en "Next"** en todas las pantallas (dejar todo por defecto)

6. **Click en "Install"**

7. **Esperar** 2-3 minutos

8. ✅ **Listo!** Ya podés continuar al Paso 1

---

## 📋 Paso 1: Descargar

1. **Click en este link:** [Descargar Sistema de Impresión](https://github.com/ConstanzaGalia/mora-gastronomia/archive/refs/heads/main.zip)

2. **Esperar** que se descargue el archivo `mora-gastronomia-main.zip`

3. El archivo se guarda en: **Descargas**

---

## 📂 Paso 2: Descomprimir

1. Ir a la carpeta **Descargas**

2. **Click derecho** en: `mora-gastronomia-main.zip`

3. Elegir: **Extraer todo...**

4. Click en: **Extraer**

5. Se abre una carpeta

---

## 📁 Paso 3: Copiar la Carpeta print-worker

1. Dentro de la carpeta que se abrió, buscar: **print-worker**

2. **Click derecho** en la carpeta **print-worker**

3. Elegir: **Copiar**

4. Ir a: **Este equipo** → **Disco local (C:)**

5. **Click derecho** en un espacio vacío → **Nueva carpeta**

6. Nombrarla: **mora**

7. **Abrir** la carpeta **mora**

8. **Click derecho** → **Pegar**

9. ✅ Ya tenés: `C:\mora\print-worker\`

---

## ⚙️ Paso 4: Instalar y Configurar (Una sola vez)

1. Abrir la carpeta: `C:\mora\print-worker\`

2. **Doble click** en: **SETUP-COMPLETO.bat**

3. Seguir las instrucciones que aparecen:
   - Te va a pedir la **IP de la impresora** (ejemplo: 192.168.1.100)
   - Te va a preguntar si querés **inicio automático** (recomendado: SÍ)
   - Va a instalar todo lo necesario

4. Al final te ofrece hacer una **prueba de impresión**

5. ✅ **Listo!** Ya queda configurado para siempre

---

## 🚀 Paso 5: Usar (Cada día)

### Si configuraste inicio automático:
```
1. Prender la PC
2. ✅ Ya funciona automáticamente
3. Ir a la web y empezar a imprimir
```

### Si NO configuraste inicio automático:
```
1. Doble click en el ícono: "Impresora Mora" (en el escritorio)
2. NO cerrar la ventana que se abre
3. ✅ Ir a la web y empezar a imprimir
```

---

## 🌐 Paso 6: Imprimir desde la Web

1. Ir a: **desarrollo-mora-gastronomia.vercel.app**

2. Iniciar sesión

3. Ir a: **Comensales**

4. Elegir empresa y fecha

5. Click en: **🖨️ IMPRIMIR TODAS LAS ETIQUETAS**

6. ✅ Las etiquetas se van a imprimir automáticamente

---

## ❓ Preguntas Frecuentes

### ¿Dónde consigo la IP de la impresora?

Ver las instrucciones completas en la web, o:
- Mirar la pantalla de la impresora (Menu → Network → IP)
- Entrar al router y ver dispositivos conectados
- Imprimir página de configuración (mantener botón Feed)

### ¿Qué pasa si reinicio la PC?

- **Con inicio automático:** No hacer nada, funciona solo
- **Sin inicio automático:** Volver a hacer doble click en "Impresora Mora"

### ¿Puedo cerrar la ventana negra?

❌ **NO!** Si la cerrás, no se van a poder imprimir etiquetas.
Podés minimizarla, pero no cerrarla.

### ¿Cómo sé si está funcionando?

Dos formas:
1. La ventana negra dice: "SISTEMA LISTO"
2. Abrir el archivo: **status.html** (en la carpeta print-worker)

---

## 📞 Si Necesitás Ayuda

Revisar los archivos:
- **INSTRUCCIONES-SIMPLES.md** → Guía ultra-rápida
- **GUIA-INICIO-FACIL.md** → Guía completa
- **README-VISUAL.md** → Documentación visual

O ejecutar:
- **VERIFICAR-IMPRESORA.bat** → Para ver si funciona

---

## ✅ Resumen en 6 Pasos

```
1. Descargar ZIP desde GitHub
2. Descomprimir
3. Copiar print-worker a C:\mora\
4. Ejecutar SETUP-COMPLETO.bat
5. Ingresar IP de la impresora
6. ¡Listo para imprimir!
```

**Tiempo total:** 10-15 minutos (solo la primera vez)

---

**Cualquier duda, avisame!** 😊
