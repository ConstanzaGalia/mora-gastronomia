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
  // Etiqueta: 70mm × 40mm (EXACTO)
  const pageWidth = 70;
  const pageHeight = 40;
  
  const doc = new jsPDF({
    unit: 'mm',
    format: [pageWidth, pageHeight],
    compress: true
  });
  
  labels.forEach((label, index) => {
    if (index > 0) {
      doc.addPage([pageWidth, pageHeight]);
    }
    
    let yPos = 4;
    const leftMargin = 2;
    
    // Encabezado compacto
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.text('MORA GASTRONOMIA', pageWidth / 2, yPos, { align: 'center' });
    yPos += 3;
    
    // Línea
    doc.setLineWidth(0.1);
    doc.line(leftMargin, yPos, pageWidth - leftMargin, yPos);
    yPos += 3;
    
    // Nombre
    doc.setFontSize(7);
    doc.text(label.name.toUpperCase(), pageWidth / 2, yPos, { align: 'center' });
    yPos += 4;
    
    // Datos ultra-compactos
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'normal');
    
    // Empresa
    doc.text(`Empresa: ${label.company}`, leftMargin, yPos);
    yPos += 3;
    
    // Turno (si existe)
    const shiftText = formatShift(label.shift);
    if (shiftText && label.sector) {
      doc.text(`Sector: ${label.sector} - Turno: ${shiftText}`, leftMargin, yPos);
      yPos += 3;
    } else if (label.sector) {
      doc.text(`Sector: ${label.sector}`, leftMargin, yPos);
      yPos += 3;
    } else if (shiftText) {
      doc.text(`Turno: ${shiftText}`, leftMargin, yPos);
      yPos += 3;
    }
    
    // Bandeja
    if (label.selections && label.selections.length > 0) {
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish) {
        doc.setFont('helvetica', 'bold');
        const bandejaText = `Bandeja: ${mainDish.option}`;
        const bandejaLines = doc.splitTextToSize(bandejaText, pageWidth - (leftMargin * 2));
        bandejaLines.forEach((line: string) => {
          doc.text(line, leftMargin, yPos);
          yPos += 3;
        });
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
