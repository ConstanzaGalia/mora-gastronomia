/**
 * Servidor de impresión con interfaz gráfica simple
 * Para usuarios finales de Mora Gastronomía
 */

const express = require('express');
const cors = require('cors');
const { ThermalPrinter, PrinterTypes } = require('node-thermal-printer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configuración de la impresora (leer de archivo si existe)
const configPath = path.join(__dirname, 'printer-config.json');
let printerConfig = {
  type: PrinterTypes.EPSON,
  interface: 'tcp://192.168.1.100',
  characterSet: 'PC858_EURO',
  removeSpecialCharacters: false,
  lineCharacter: '=',
  options: {
    timeout: 5000
  }
};

// Cargar configuración si existe
if (fs.existsSync(configPath)) {
  try {
    const savedConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    printerConfig = { ...printerConfig, ...savedConfig };
    console.log('[OK] Configuración cargada desde archivo');
  } catch (error) {
    console.log('[!] Error al cargar configuración, usando valores por defecto');
  }
}

// Función para normalizar texto
function normalizeText(text) {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/gi, 'n')
    .replace(/Ñ/gi, 'N');
}

// Función para formatear fecha en español
function formatSpanishDate(dateString) {
  const date = new Date(dateString);
  const days = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  
  return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'mora-print-worker',
    timestamp: new Date().toISOString(),
    printerConfig: {
      type: printerConfig.type,
      interface: printerConfig.interface
    }
  });
});

// Test de impresión
app.post('/test', async (req, res) => {
  try {
    const printer = new ThermalPrinter(printerConfig);
    
    printer.alignCenter();
    printer.bold(true);
    printer.setTextSize(1, 1);
    printer.println('MORA GASTRONOMIA');
    printer.bold(false);
    printer.drawLine();
    printer.println('Prueba de impresion');
    printer.println(new Date().toLocaleString('es-AR'));
    printer.drawLine();
    printer.newLine();
    printer.println('OK - Funciona correctamente');
    printer.newLine();
    printer.cut();
    
    await printer.execute();
    
    res.json({ success: true, message: 'Etiqueta de prueba impresa' });
  } catch (error) {
    console.error('Error en test:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      tip: 'Verifica la IP de la impresora en printer-config.json'
    });
  }
});

// Imprimir etiqueta individual
app.post('/print', async (req, res) => {
  try {
    const { name, company, sector, date, shift } = req.body;
    
    if (!name || !company || !date) {
      return res.status(400).json({ 
        success: false, 
        error: 'Faltan datos requeridos' 
      });
    }

    const printer = new ThermalPrinter(printerConfig);
    
    // Encabezado
    printer.alignCenter();
    printer.bold(true);
    printer.setTextSize(1, 1);
    printer.println(normalizeText('MORA GASTRONOMIA'));
    printer.bold(false);
    printer.drawLine();
    
    // Nombre
    printer.bold(true);
    printer.setTextSize(1, 1);
    printer.println(normalizeText(name.toUpperCase()));
    printer.bold(false);
    printer.newLine();
    
    // Empresa
    printer.alignLeft();
    printer.println(normalizeText(`Empresa: ${company}`));
    
    // Sector (si existe)
    if (sector) {
      printer.println(normalizeText(`Sector: ${sector}`));
    }
    
    // Fecha y turno
    printer.println(normalizeText(`Fecha: ${formatSpanishDate(date)}`));
    if (shift) {
      printer.println(normalizeText(`Turno: ${shift}`));
    }
    
    printer.drawLine();
    printer.newLine();
    printer.cut();
    
    await printer.execute();
    
    res.json({ success: true, message: 'Etiqueta impresa' });
  } catch (error) {
    console.error('Error al imprimir:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Imprimir lote de etiquetas
app.post('/print-batch', async (req, res) => {
  try {
    const { labels } = req.body;
    
    if (!Array.isArray(labels) || labels.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Se requiere un array de etiquetas' 
      });
    }

    const results = [];
    
    for (const label of labels) {
      try {
        const printer = new ThermalPrinter(printerConfig);
        
        // Encabezado
        printer.alignCenter();
        printer.bold(true);
        printer.setTextSize(1, 1);
        printer.println(normalizeText('MORA GASTRONOMIA'));
        printer.bold(false);
        printer.drawLine();
        
        // Nombre
        printer.bold(true);
        printer.setTextSize(1, 1);
        printer.println(normalizeText(label.name.toUpperCase()));
        printer.bold(false);
        printer.newLine();
        
        // Empresa
        printer.alignLeft();
        printer.println(normalizeText(`Empresa: ${label.company}`));
        
        // Sector
        if (label.sector) {
          printer.println(normalizeText(`Sector: ${label.sector}`));
        }
        
        // Fecha y turno
        printer.println(normalizeText(`Fecha: ${formatSpanishDate(label.date)}`));
        if (label.shift) {
          printer.println(normalizeText(`Turno: ${label.shift}`));
        }
        
        printer.drawLine();
        printer.newLine();
        printer.cut();
        
        await printer.execute();
        
        results.push({ 
          name: label.name, 
          success: true 
        });
      } catch (error) {
        results.push({ 
          name: label.name, 
          success: false, 
          error: error.message 
        });
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    
    res.json({ 
      success: true, 
      message: `${successCount} de ${labels.length} etiquetas impresas`,
      results 
    });
  } catch (error) {
    console.error('Error en lote:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Actualizar configuración
app.post('/config', (req, res) => {
  try {
    const { printerIp, printerType } = req.body;
    
    if (printerIp) {
      printerConfig.interface = `tcp://${printerIp}`;
    }
    
    if (printerType && PrinterTypes[printerType]) {
      printerConfig.type = PrinterTypes[printerType];
    }
    
    // Guardar configuración
    fs.writeFileSync(configPath, JSON.stringify(printerConfig, null, 2));
    
    res.json({ 
      success: true, 
      message: 'Configuración actualizada',
      config: printerConfig
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log('');
  console.log('==========================================');
  console.log('  MORA GASTRONOMIA - IMPRESORA ETIQUETAS');
  console.log('==========================================');
  console.log('');
  console.log('[OK] Servidor de impresion iniciado');
  console.log(`[OK] Puerto: ${PORT}`);
  console.log(`[OK] IP Impresora: ${printerConfig.interface}`);
  console.log('');
  console.log('==========================================');
  console.log('  SISTEMA LISTO - NO CERRAR ESTA VENTANA');
  console.log('==========================================');
  console.log('');
  console.log('[i] Las etiquetas se pueden imprimir desde la web');
  console.log('[i] Para detener: cerrar esta ventana');
  console.log('');
});

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
  console.error('[ERROR]', error.message);
});

process.on('unhandledRejection', (error) => {
  console.error('[ERROR]', error.message);
});
