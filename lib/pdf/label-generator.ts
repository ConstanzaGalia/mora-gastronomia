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
  // Etiqueta: 40mm × 30mm (tamaño real confirmado)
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
    let yPos = 3; // Margen superior mínimo
    const lineSpacing = 2;
    
    // Nombre ultra-compacto
    doc.setFontSize(5);
    doc.setFont('helvetica', 'bold');
    const nameLines = doc.splitTextToSize(label.name.toUpperCase(), maxWidth);
    nameLines.forEach((line: string) => {
      doc.text(line, leftMargin, yPos);
      yPos += lineSpacing;
    });
    
    // Datos mini
    doc.setFontSize(4);
    doc.setFont('helvetica', 'normal');
    
    // Empresa - solo primera línea si es muy largo
    const companyLines = doc.splitTextToSize(`Emp: ${label.company}`, maxWidth);
    if (companyLines.length > 0) {
      doc.text(companyLines[0], leftMargin, yPos);
      yPos += lineSpacing;
    }
    
    // Omitir Sector y Turno para ahorrar espacio
    // Solo mostrar lo esencial: nombre, empresa y bandeja
    
    // Bandeja
    if (label.selections && label.selections.length > 0) {
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish && yPos < pageHeight - 2) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(4.5);
        const bandejaLines = doc.splitTextToSize(`Band: ${mainDish.option}`, maxWidth);
        // Limitar a máximo 3 líneas
        const maxLines = Math.min(bandejaLines.length, 3);
        for (let i = 0; i < maxLines; i++) {
          if (yPos < pageHeight - 1) {
            doc.text(bandejaLines[i], leftMargin, yPos);
            yPos += lineSpacing;
          }
        }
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
