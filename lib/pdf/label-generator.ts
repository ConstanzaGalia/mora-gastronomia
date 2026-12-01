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
  // Etiqueta: 40mm × 30mm (tamaño del software de impresión)
  const pageWidth = 40;
  const pageHeight = 30;
  
  const doc = new jsPDF({
    unit: 'mm',
    format: [pageWidth, pageHeight],
    compress: true
  });
  
  labels.forEach((label, index) => {
    if (index > 0) {
      doc.addPage([pageWidth, pageHeight]);
    }
    
    const leftMargin = 1.5;
    const rightMargin = 1.5;
    const maxWidth = pageWidth - leftMargin - rightMargin;
    let yPos = 3; // Empezar más arriba en etiqueta más chica
    const lineSpacing = 2.5; // Menos espacio entre líneas
    
    // Encabezado - mini
    doc.setFontSize(5);
    doc.setFont('helvetica', 'bold');
    doc.text('MORA GASTRONOMIA', leftMargin, yPos);
    yPos += lineSpacing;
    
    // Línea
    doc.setLineWidth(0.1);
    doc.line(leftMargin, yPos, pageWidth - rightMargin, yPos);
    yPos += lineSpacing;
    
    // Nombre - compacto
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'bold');
    const nameLines = doc.splitTextToSize(label.name.toUpperCase(), maxWidth);
    nameLines.forEach((line: string) => {
      doc.text(line, leftMargin, yPos);
      yPos += lineSpacing;
    });
    
    // Datos ultra-compactos
    doc.setFontSize(4.5);
    doc.setFont('helvetica', 'normal');
    
    // Empresa con ajuste
    const companyLines = doc.splitTextToSize(`Emp: ${label.company}`, maxWidth);
    companyLines.forEach((line: string) => {
      doc.text(line, leftMargin, yPos);
      yPos += lineSpacing - 0.5;
    });
    
    // Sector y Turno
    const shiftText = formatShift(label.shift);
    if (label.sector || shiftText) {
      let extraInfo = '';
      if (label.sector && shiftText) {
        extraInfo = `${label.sector} | ${shiftText}`;
      } else if (label.sector) {
        extraInfo = label.sector;
      } else if (shiftText) {
        extraInfo = shiftText;
      }
      
      const extraLines = doc.splitTextToSize(extraInfo, maxWidth);
      extraLines.forEach((line: string) => {
        doc.text(line, leftMargin, yPos);
        yPos += lineSpacing - 0.5;
      });
    }
    
    // Bandeja
    if (label.selections && label.selections.length > 0) {
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish && yPos < pageHeight - 3) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5);
        const bandejaLines = doc.splitTextToSize(`Band: ${mainDish.option}`, maxWidth);
        bandejaLines.forEach((line: string) => {
          if (yPos < pageHeight - 1.5) {
            doc.text(line, leftMargin, yPos);
            yPos += lineSpacing - 0.5;
          }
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
