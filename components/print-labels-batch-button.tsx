'use client'

import { useState } from 'react';
import { generateBatchLabels, type LabelData as PDFLabelData } from '@/lib/pdf/label-generator';

type LabelData = {
  nombre: string
  apellido: string
  sector?: string
  empresa: string
  fecha: string
  turno?: 'MORNING' | 'AFTERNOON' | null
  selections?: Array<{
    category: string;
    option: string;
  }>;
}

type PrintLabelsBatchButtonProps = {
  labels: LabelData[]
  companyName: string
  date: string
}

export function PrintLabelsBatchButton({
  labels,
  companyName,
  date
}: PrintLabelsBatchButtonProps) {
  const [printing, setPrinting] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  
  async function handlePrintAll() {
    if (labels.length === 0) {
      alert('No hay comensales para imprimir');
      return;
    }
    
    const confirmed = confirm(
      `¿Descargar PDF con ${labels.length} etiqueta${labels.length === 1 ? '' : 's'} para ${companyName}?`
    );
    
    if (!confirmed) return;
    
    setPrinting(true);
    setProgress(`Generando PDF...`);
    
    try {
      // Convertir al formato del PDF
      const pdfLabels: PDFLabelData[] = labels.map(label => ({
        name: `${label.nombre} ${label.apellido}`,
        company: label.empresa,
        sector: label.sector,
        date: label.fecha,
        shift: label.turno,
        selections: label.selections
      }));
      
      generateBatchLabels(pdfLabels, date);
      
      setProgress(`PDF descargado: ${labels.length} etiquetas`);
      
      setTimeout(() => {
        setProgress(null);
        setPrinting(false);
      }, 2000);
      
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      console.error('Error:', err);
      alert(`Error al generar PDF: ${message}`);
      setProgress(null);
      setPrinting(false);
    }
  }
  
  return (
    <div style={{ display: 'inline-block' }}>
      <button
        onClick={handlePrintAll}
        disabled={printing || labels.length === 0}
        className="primary-button"
        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
      >
        <span>🏷️</span>
        <span>
          {printing 
            ? progress || 'Generando PDF...' 
            : `Descargar Etiquetas PDF (${labels.length})`}
        </span>
      </button>
    </div>
  );
}
