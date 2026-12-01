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
  // Etiqueta: 70mm × 40mm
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
    
    let yPos = 3.5;
    const leftMargin = 2;
    const lineSpacing = 2.8;
    
    // Encabezado mini
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'bold');
    doc.text('MORA GASTRONOMIA', pageWidth / 2, yPos, { align: 'center' });
    yPos += lineSpacing + 0.5;
    
    // Línea delgada
    doc.setLineWidth(0.1);
    doc.line(leftMargin, yPos, pageWidth - leftMargin, yPos);
    yPos += lineSpacing + 0.5;
    
    // Nombre compacto
    doc.setFontSize(6);
    const nameParts = label.name.toUpperCase().split(' ');
    if (nameParts.length > 2) {
      // Si el nombre es muy largo, usar solo nombre y apellido
      doc.text(`${nameParts[0]} ${nameParts[nameParts.length - 1]}`, pageWidth / 2, yPos, { align: 'center' });
    } else {
      doc.text(label.name.toUpperCase(), pageWidth / 2, yPos, { align: 'center' });
    }
    yPos += lineSpacing + 1;
    
    // Datos mini
    doc.setFontSize(5);
    doc.setFont('helvetica', 'normal');
    
    // Empresa
    doc.text(`Emp: ${label.company}`, leftMargin, yPos);
    yPos += lineSpacing;
    
    // Sector y Turno en la misma línea si existen
    const shiftText = formatShift(label.shift);
    let extraInfo = '';
    if (label.sector && shiftText) {
      extraInfo = `Sec: ${label.sector} | T: ${shiftText}`;
    } else if (label.sector) {
      extraInfo = `Sector: ${label.sector}`;
    } else if (shiftText) {
      extraInfo = `Turno: ${shiftText}`;
    }
    
    if (extraInfo) {
      doc.text(extraInfo, leftMargin, yPos);
      yPos += lineSpacing;
    }
    
    // Bandeja en negrita
    if (label.selections && label.selections.length > 0) {
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        // Acortar "Bandeja" a "Band"
        const bandejaText = `Band: ${mainDish.option}`;
        const maxWidth = pageWidth - (leftMargin * 2);
        const lines = doc.splitTextToSize(bandejaText, maxWidth);
        lines.forEach((line: string) => {
          if (yPos < pageHeight - 2) { // Verificar que no se salga
            doc.text(line, leftMargin, yPos);
            yPos += lineSpacing;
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
