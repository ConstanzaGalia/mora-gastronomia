import jsPDF from 'jspdf';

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
  // Etiqueta HORIZONTAL: 70mm ancho × 40mm alto
  const labelWidth = 70; // mm
  const labelHeight = 40; // mm
  
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [labelHeight, labelWidth] // invertido para landscape
  });
  
  labels.forEach((label, index) => {
    if (index > 0) {
      doc.addPage([labelHeight, labelWidth]);
    }
    
    let yPos = 5; // Empezar más arriba
    const leftMargin = 3;
    const lineHeight = 4;
    
    // Encabezado
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('MORA GASTRONOMIA', labelWidth / 2, yPos, { align: 'center' });
    yPos += lineHeight;
    
    // Línea separadora
    doc.setLineWidth(0.2);
    doc.line(leftMargin, yPos, labelWidth - leftMargin, yPos);
    yPos += lineHeight;
    
    // Nombre (destacado)
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    const nameLines = doc.splitTextToSize(label.name.toUpperCase(), labelWidth - (leftMargin * 2));
    nameLines.forEach((line: string) => {
      doc.text(line, labelWidth / 2, yPos, { align: 'center' });
      yPos += 4;
    });
    yPos += 1;
    
    // Datos compactos
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    
    // Empresa
    doc.text(`Empresa: ${label.company}`, leftMargin, yPos);
    yPos += 3.5;
    
    // Sector (si existe)
    if (label.sector) {
      doc.text(`Sector: ${label.sector}`, leftMargin, yPos);
      yPos += 3.5;
    }
    
    // Turno (si existe)
    const shiftText = formatShift(label.shift);
    if (shiftText) {
      doc.text(`Turno: ${shiftText}`, leftMargin, yPos);
      yPos += 3.5;
    }
    
    // Solo mostrar Bandeja (plato principal)
    if (label.selections && label.selections.length > 0) {
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish) {
        doc.setFont('helvetica', 'bold');
        doc.text(`Bandeja: ${mainDish.option}`, leftMargin, yPos);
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
