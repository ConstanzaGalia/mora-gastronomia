# 🏷️ Sistema de Impresión de Etiquetas - Mora Gastronomía

## 📦 Setup Inicial (Una sola vez)

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  🎯 OPCIÓN FÁCIL: SETUP AUTOMÁTICO                     │
│                                                         │
│  📄 Hacer doble click en: SETUP-COMPLETO.bat           │
│                                                         │
│  ✅ Ya está! Todo configurado automáticamente          │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### El setup va a:
- ✅ Instalar todo lo necesario
- ✅ Pedir la IP de la impresora
- ✅ Crear el icono en el escritorio
- ✅ Opcionalmente configurar inicio automático

---

## 🚀 Uso Diario

### Opción 1: Inicio Manual

```
┌────────────────────────────────────────────┐
│                                            │
│  🖥️  ESCRITORIO                            │
│                                            │
│      🏷️ Impresora Mora                     │
│         (Hacer doble click)                │
│                                            │
│  ➡️  Se abre ventana negra                 │
│      ⚠️  NO CERRAR                         │
│                                            │
│  ➡️  Se abre navegador con estado          │
│      ✅ "Sistema Funcionando"              │
│                                            │
│  ✅ LISTO! Ya podés imprimir               │
│                                            │
└────────────────────────────────────────────┘
```

### Opción 2: Inicio Automático (Recomendado)

```
┌────────────────────────────────────────────┐
│                                            │
│  🔌 Encender la PC                         │
│                                            │
│  ⏳ Esperar que inicie Windows             │
│                                            │
│  ✅ El sistema arranca solo                │
│                                            │
│  ✅ LISTO! Ya podés imprimir               │
│                                            │
└────────────────────────────────────────────┘
```

---

## 🌐 Imprimir desde la Web

```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│  1️⃣  Abrir: desarrollo-mora-gastronomia.vercel.app      │
│                                                          │
│  2️⃣  Ir a: Comensales                                   │
│                                                          │
│  3️⃣  Elegir empresa y fecha                             │
│                                                          │
│  4️⃣  Click en: 🖨️ IMPRIMIR TODAS LAS ETIQUETAS (##)    │
│                                                          │
│  5️⃣  Confirmar                                          │
│                                                          │
│  6️⃣  Esperar... (muestra progreso)                      │
│                                                          │
│  ✅  Listo! Las etiquetas se imprimieron                │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

**También se puede imprimir de a una:**

```
👤 Nombre del comensal          🏷️ ← Click acá
```

---

## 🔍 Verificar que Funciona

### Método 1: Ventana del Servidor

```
┌────────────────────────────────────────────┐
│  Mora Gastronomía - Impresora Etiquetas   │
├────────────────────────────────────────────┤
│                                            │
│  [OK] Servidor de impresión iniciado      │
│  [OK] Puerto: 3001                         │
│  [OK] IP Impresora: 192.168.1.100          │
│                                            │
│  ========================================  │
│    SISTEMA LISTO - NO CERRAR ESTA VENTANA │
│  ========================================  │
│                                            │
└────────────────────────────────────────────┘

✅ Si ves esto → Funciona
```

### Método 2: Panel Visual

```
📄 Hacer doble click en: status.html

┌────────────────────────────────────────────┐
│   🏷️  Sistema de Impresión                 │
│      Mora Gastronomía                      │
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │                                      │ │
│  │  ✅                                  │ │
│  │  Sistema Funcionando                │ │
│  │                                      │ │
│  │  Las etiquetas se pueden imprimir   │ │
│  │  desde la web                        │ │
│  │                                      │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  🔄 Verificar Estado                       │
│  🖨️  Imprimir Prueba                       │
│                                            │
└────────────────────────────────────────────┘
```

### Método 3: Comando Rápido

```
📄 Hacer doble click en: VERIFICAR-IMPRESORA.bat

Resultado:
  [OK] El sistema de impresión está FUNCIONANDO ✅
  O
  [X] El sistema de impresión NO está corriendo ❌
```

---

## ❌ Solución de Problemas

### Problema: "Sistema NO está corriendo"

```
🔧 Solución:

  1. 🖱️  Doble click en "Impresora Mora" (escritorio)
  2. ⏳ Esperar mensaje "SISTEMA LISTO"
  3. ✅ Intentar de nuevo
```

### Problema: "Error al imprimir"

```
🔧 Verificar:

  ☑️  Impresora encendida?
  ☑️  Tiene papel?
  ☑️  Está conectada al WiFi?
  ☑️  La ventana negra está abierta?
  ☑️  La IP es correcta?

Si todo está bien:
  1. ❌ Cerrar la ventana negra
  2. 🔄 Volver a abrir "Impresora Mora"
  3. ✅ Intentar de nuevo
```

### Problema: "No sale nada de la impresora"

```
🔧 Verificar IP:

  1. 📄 Abrir: printer-config.json
  
  2. 👀 Ver la línea:
     "interface": "tcp://192.168.1.100"
     
  3. ✏️  Cambiar la IP si es incorrecta
  
  4. 💾 Guardar
  
  5. 🔄 Reiniciar el sistema:
     - Cerrar la ventana negra
     - Volver a abrir "Impresora Mora"
```

---

## 📁 Archivos Importantes

| Archivo | Para Qué Sirve | Cuándo Usarlo |
|---------|----------------|---------------|
| **SETUP-COMPLETO.bat** | Configurar todo | Primera vez (una sola vez) |
| **ARRANCAR-IMPRESORA.bat** | Iniciar el sistema | Cada día (si no hay inicio auto) |
| **VERIFICAR-IMPRESORA.bat** | Ver si funciona | Cuando tengas dudas |
| **status.html** | Panel visual | Para ver estado detallado |
| **INSTRUCCIONES-SIMPLES.md** | Guía rápida | Para imprimir/tener a mano |
| **printer-config.json** | Config de IP | Si cambió la IP |

---

## 🎯 Checklist Diario

```
Antes de comenzar a imprimir:

□ PC encendida
□ Impresora encendida
□ Impresora con papel
□ Sistema de impresión iniciado
  (ventana "Impresora Mora" abierta O inicio automático)
□ Verificar en status.html: "✅ Sistema Funcionando"

✅ Todo OK? A imprimir!
```

---

## 🔄 Flujo Completo Visual

```
┌─────────────────────────────────────────────────────────────┐
│                    FLUJO DE IMPRESIÓN                       │
└─────────────────────────────────────────────────────────────┘

   👤 Usuario en la web
      (desarrollo-mora-gastronomia.vercel.app)
              │
              │ Click en 🖨️ Imprimir
              ▼
   ☁️  Servidor Vercel (Next.js)
              │
              │ Envía datos
              ▼
   🖥️  Print Worker (Local - PC de Mora)
      (localhost:3001)
              │
              │ Formatea etiqueta
              ▼
   📡 WiFi / Red Local
              │
              │ TCP/IP
              ▼
   🖨️  Impresora Térmica
      (192.168.1.100)
              │
              │ Imprime
              ▼
   🏷️  Etiqueta impresa!

   ┌─────────────────────────┐
   │ Juan Pérez              │
   │ Empresa: ACME Corp      │
   │ Sector: Administración  │
   │ Fecha: Lun 30 Nov       │
   │ Turno: Almuerzo         │
   └─────────────────────────┘
```

---

## 💡 Tips y Trucos

### ✅ **Mejores Prácticas:**

1. **Iniciar al comenzar el día**
   - Llegar a Mora → Encender PC → Abrir "Impresora Mora"
   
2. **Dejar la ventana minimizada**
   - No cerrar, solo minimizar
   
3. **IP fija en el router**
   - Configurar IP estática para la impresora
   - Así nunca cambia
   
4. **Inicio automático**
   - Lo mejor para no olvidarse

### 🎓 **Para Capacitar:**

```
👨‍🏫 Enseñar a un nuevo empleado:

1. Mostrar el ícono "Impresora Mora" en el escritorio
2. Hacer doble click juntos
3. Explicar: "Esta ventana NO se cierra"
4. Ir a la web y probar imprimir 1 etiqueta
5. ✅ Listo!

Tiempo: 5 minutos
```

### 🔧 **Para IT/Soporte:**

```
📞 Si te llaman porque no funciona:

1. ¿Está abierta la ventana negra?
   NO → Que abran "Impresora Mora"
   
2. ¿Dice "SISTEMA LISTO"?
   NO → Revisar IP en printer-config.json
   
3. ¿La impresora responde a ping?
   ping 192.168.1.100
   NO → Problema de red/impresora
   
4. ¿Funciona el test?
   Abrir: PROBAR.bat
   NO → Verificar IP/tipo de impresora
```

---

## 📱 Contacto y Soporte

```
📧 Para soporte técnico:
   Revisar los archivos de documentación en /docs

🐛 Si encontrás un bug:
   Verificar impresora.log en la carpeta print-worker

📖 Documentación completa:
   Ver GUIA-INICIO-FACIL.md
```

---

## ✅ Resumen en 30 Segundos

```
╔═══════════════════════════════════════════════╗
║                                               ║
║  🎯 PARA IMPRIMIR ETIQUETAS EN MORA:         ║
║                                               ║
║  1. Doble click: "Impresora Mora"            ║
║  2. NO cerrar la ventana                     ║
║  3. Ir a la web → Click 🖨️                   ║
║  4. ✅ Listo!                                ║
║                                               ║
║  🔥 Mejor: Configurar inicio automático      ║
║     → Olvidarse de todo                      ║
║                                               ║
╚═══════════════════════════════════════════════╝
```

---

**¿Necesitás más ayuda?**

👉 Lee: **INSTRUCCIONES-SIMPLES.md** (versión ultra-corta)  
👉 O: **GUIA-INICIO-FACIL.md** (versión completa)
