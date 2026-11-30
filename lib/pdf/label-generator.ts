import { jsPDF } from 'jspdf';

export type LabelData = {
  name: string;
  company: string;
  sector?: string;
  date: string;
  shift?: 'MORNING' | 'AFTERNOON' | null;
  selections?: Array<{
    category: string;
    option: string;
  }>;
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const days = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  
  return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

function formatShift(shift?: 'MORNING' | 'AFTERNOON' | null): string | undefined {
  if (!shift) return undefined;
  return shift === 'MORNING' ? 'Mañana' : 'Tarde';
}

export function generateLabelPDF(labels: LabelData[], filename: string = 'etiquetas-mora.pdf'): void {
  // Tamaño de etiqueta térmica 58mm de ancho
  // 58mm = ~2.28 inches = 164 puntos aprox
  // Alto: flexible, ajustamos según contenido
  const labelWidth = 70; // mm (un poco más de margen)
  const labelHeight = 100; // mm (ajustable)
  
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [labelWidth, labelHeight]
  });
  
  labels.forEach((label, index) => {
    if (index > 0) {
      doc.addPage([labelWidth, labelHeight]);
    }
    
    let yPos = 8;
    const leftMargin = 5;
    const lineHeight = 5;
    
    // Encabezado
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('MORA GASTRONOMIA', labelWidth / 2, yPos, { align: 'center' });
    yPos += lineHeight + 1;
    
    // Línea separadora
    doc.setLineWidth(0.3);
    doc.line(leftMargin, yPos, labelWidth - leftMargin, yPos);
    yPos += lineHeight;
    
    // Nombre (destacado)
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    const nameLines = doc.splitTextToSize(label.name.toUpperCase(), labelWidth - (leftMargin * 2));
    doc.text(nameLines, labelWidth / 2, yPos, { align: 'center' });
    yPos += (nameLines.length * lineHeight) + 2;
    
    // Datos en formato compacto
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    
    // Empresa
    const companyText = `Empresa: ${label.company}`;
    const companyLines = doc.splitTextToSize(companyText, labelWidth - (leftMargin * 2));
    doc.text(companyLines, leftMargin, yPos);
    yPos += companyLines.length * lineHeight;
    
    // Sector (si existe)
    if (label.sector) {
      const sectorText = `Sector: ${label.sector}`;
      const sectorLines = doc.splitTextToSize(sectorText, labelWidth - (leftMargin * 2));
      doc.text(sectorLines, leftMargin, yPos);
      yPos += sectorLines.length * lineHeight;
    }
    
    // Fecha
    doc.text(`Fecha: ${formatDate(label.date)}`, leftMargin, yPos);
    yPos += lineHeight;
    
    // Turno (si existe)
    const shiftText = formatShift(label.shift);
    if (shiftText) {
      doc.text(`Turno: ${shiftText}`, leftMargin, yPos);
      yPos += lineHeight;
    }
    
    // Solo mostrar Bandeja (plato principal)
    if (label.selections && label.selections.length > 0) {
      yPos += 2; // Espacio extra
      
      // Filtrar solo la bandeja/plato principal
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish) {
        const selectionText = `${mainDish.category}: ${mainDish.option}`;
        const selectionLines = doc.splitTextToSize(selectionText, labelWidth - (leftMargin * 2));
        doc.text(selectionLines, leftMargin, yPos);
        yPos += selectionLines.length * lineHeight;
      }
    }
  });
  
  // Descargar el PDF
  doc.save(filename);
}

export function generateSingleLabel(label: LabelData): void {
  const filename = `etiqueta-${label.name.toLowerCase().replace(/\s+/g, '-')}.pdf`;
  generateLabelPDF([label], filename);
}

export function generateBatchLabels(labels: LabelData[], date: string): void {
  const dateStr = date.split('T')[0];
  const filename = `mora-etiquetas-${dateStr}.pdf`;
  generateLabelPDF(labels, filename);
}
