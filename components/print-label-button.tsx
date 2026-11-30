'use client'

import { useState } from 'react';
import { generateSingleLabel, type LabelData } from '@/lib/pdf/label-generator';

type PrintLabelButtonProps = {
  dinerId: string
  dinerName: string
  dinerSurname: string
  sector?: string
  company: string
  companyId: string
  date: string
  shift?: 'MORNING' | 'AFTERNOON' | null
  selections?: Array<{
    category: string;
    option: string;
  }>;
}

export function PrintLabelButton({
  dinerId,
  dinerName,
  dinerSurname,
  sector,
  company,
  companyId,
  date,
  shift,
  selections
}: PrintLabelButtonProps) {
  const [printing, setPrinting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  async function handlePrint() {
    setPrinting(true);
    setStatus('idle');
    
    try {
      const labelData: LabelData = {
        name: `${dinerName} ${dinerSurname}`,
        company,
        sector: sector || undefined,
        date,
        shift,
        selections
      };
      
      generateSingleLabel(labelData);
      
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2000);
      
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      console.error('Error:', err);
      setStatus('error');
      alert(`Error al generar PDF: ${message}`);
    } finally {
      setPrinting(false);
    }
  }
  
  return (
    <button
      onClick={handlePrint}
      disabled={printing}
      className="text-button"
      title="Imprimir etiqueta"
      style={{ fontSize: '1.2rem' }}
    >
      {status === 'success' ? '✅' : printing ? '⏳' : status === 'error' ? '❌' : '🏷️'}
    </button>
  );
}
