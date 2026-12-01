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

function findSelection(
  selections: LabelData['selections'],
  matchers: string[]
): { category: string; option: string } | undefined {
  return selections?.find(s => {
    const category = s.category.toLowerCase();
    return matchers.some(m => category.includes(m));
  });
}

export function generateLabelPDF(labels: LabelData[], filename: string = 'etiquetas-mora.pdf'): void {
  // Debe coincidir con el "Stock" configurado en el driver de la impresora (60 × 30 mm)
  const pageWidth = 60;
  const pageHeight = 30;
  const marginLeft = 5;
  const marginRight = 3;
  const maxWidth = pageWidth - marginLeft - marginRight;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [pageWidth, pageHeight],
    compress: true
  });

  const writeLines = (text: string, yPos: number, maxLines: number, lineHeight: number): number => {
    const lines: string[] = doc.splitTextToSize(text, maxWidth).slice(0, maxLines);
    lines.forEach((line) => {
      doc.text(line, marginLeft, yPos);
      yPos += lineHeight;
    });
    return yPos;
  };

  labels.forEach((label, index) => {
    if (index > 0) {
      doc.addPage([pageWidth, pageHeight], 'landscape');
    }

    let yPos = 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    yPos = writeLines(label.name.toUpperCase(), yPos, 2, 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    yPos = writeLines(`Empresa: ${label.company}`, yPos, 1, 3.3);

    const shiftText = formatShift(label.shift);
    const extraInfo = [label.sector, shiftText].filter(Boolean).join(' | ');
    if (extraInfo) {
      yPos = writeLines(extraInfo, yPos, 1, 3.3);
    }

    const mainDish = findSelection(label.selections, ['bandeja', 'principal', 'plato']);
    const drink = findSelection(label.selections, ['bebida']);

    const bandejaMaxLines = drink ? 1 : 2;

    if (mainDish) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      yPos = writeLines(`Bandeja: ${mainDish.option}`, yPos + 0.5, bandejaMaxLines, 3.5);
    }

    if (drink) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      writeLines(`Bebida: ${drink.option}`, yPos + 0.3, 1, 3.3);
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
