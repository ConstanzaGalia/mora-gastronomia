'use client'

import { useEffect } from 'react'

type PageSize = 'portrait' | 'landscape'

export function DinerPrintButton({ pageSize = 'portrait' }: { pageSize?: PageSize }) {
  useEffect(() => {
    const id = window.setTimeout(() => printWithPageSize(pageSize), 400)
    return () => window.clearTimeout(id)
  }, [pageSize])

  return (
    <button className="primary-button" type="button" onClick={() => printWithPageSize(pageSize)}>
      Guardar PDF
    </button>
  )
}

function printWithPageSize(pageSize: PageSize) {
  document.querySelectorAll('[data-print-page]').forEach((node) => node.remove())
  const style = document.createElement('style')
  style.setAttribute('data-print-page', '')
  style.textContent =
    pageSize === 'landscape'
      ? '@page { size: A4 landscape; margin: 8mm; }'
      : '@page { size: A4; margin: 16mm; }'
  document.head.appendChild(style)
  const cleanup = () => {
    style.remove()
    window.removeEventListener('afterprint', cleanup)
  }
  window.addEventListener('afterprint', cleanup)
  window.print()
}
