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
  // Etiqueta VERTICAL en el rollo: 4cm ancho × 7cm alto
  const labelWidth = 40; // mm (4cm de ancho)
  const labelHeight = 70; // mm (7cm de alto)
  
  const doc = new jsPDF({
    orientation: 'portrait', // vertical
    unit: 'mm',
    format: [labelWidth, labelHeight]
  });
  
  labels.forEach((label, index) => {
    if (index > 0) {
      doc.addPage([labelWidth, labelHeight]);
    }
    
    let yPos = 8; // Empezar con margen superior
    const leftMargin = 2;
    const lineHeight = 5; // Espaciado vertical
    
    // Encabezado
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('MORA', labelWidth / 2, yPos, { align: 'center' });
    yPos += 4;
    doc.text('GASTRONOMIA', labelWidth / 2, yPos, { align: 'center' });
    yPos += lineHeight;
    
    // Línea separadora
    doc.setLineWidth(0.2);
    doc.line(leftMargin, yPos, labelWidth - leftMargin, yPos);
    yPos += lineHeight + 1;
    
    // Nombre (destacado y en múltiples líneas si es necesario)
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    const nameLines = doc.splitTextToSize(label.name.toUpperCase(), labelWidth - (leftMargin * 2));
    nameLines.forEach(line => {
      doc.text(line, labelWidth / 2, yPos, { align: 'center' });
      yPos += 4.5;
    });
    yPos += 1;
    
    // Datos en formato compacto vertical
    const dataLineHeight = 4;
    doc.setFontSize(6);
    
    // Empresa
    doc.setFont('helvetica', 'bold');
    doc.text('Empresa:', leftMargin, yPos);
    yPos += dataLineHeight;
    doc.setFont('helvetica', 'normal');
    const companyLines = doc.splitTextToSize(label.company, labelWidth - (leftMargin * 2));
    companyLines.forEach((line: string) => {
      doc.text(line, leftMargin, yPos);
      yPos += dataLineHeight;
    });
    
    // Sector (si existe)
    if (label.sector) {
      doc.setFont('helvetica', 'bold');
      doc.text('Sector:', leftMargin, yPos);
      yPos += dataLineHeight;
      doc.setFont('helvetica', 'normal');
      const sectorLines = doc.splitTextToSize(label.sector, labelWidth - (leftMargin * 2));
      sectorLines.forEach((line: string) => {
        doc.text(line, leftMargin, yPos);
        yPos += dataLineHeight;
      });
    }
    
    // Turno (si existe)
    const shiftText = formatShift(label.shift);
    if (shiftText) {
      doc.setFont('helvetica', 'bold');
      doc.text('Turno:', leftMargin, yPos);
      yPos += dataLineHeight;
      doc.setFont('helvetica', 'normal');
      doc.text(shiftText, leftMargin, yPos);
      yPos += dataLineHeight;
    }
    
    // Solo mostrar Bandeja (plato principal)
    if (label.selections && label.selections.length > 0) {
      yPos += 1;
      
      // Filtrar solo la bandeja/plato principal
      const mainDish = label.selections.find(s => 
        s.category.toLowerCase().includes('bandeja') || 
        s.category.toLowerCase().includes('principal') ||
        s.category.toLowerCase().includes('plato')
      );
      
      if (mainDish) {
        doc.setFont('helvetica', 'bold');
        doc.text('Bandeja:', leftMargin, yPos);
        yPos += dataLineHeight;
        
        doc.setFont('helvetica', 'normal');
        const dishLines = doc.splitTextToSize(mainDish.option, labelWidth - (leftMargin * 2));
        dishLines.forEach((line: string) => {
          doc.text(line, leftMargin, yPos);
          yPos += dataLineHeight;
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
