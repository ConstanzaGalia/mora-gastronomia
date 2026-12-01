'use client'

import { useState } from 'react'
import type { ExpenseMethod } from '@/lib/balance'

const METHODS: { value: ExpenseMethod; label: string }[] = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TARJETA', label: 'Tarjeta' },
  { value: 'CUENTA_CORRIENTE', label: 'Cuenta corriente' },
]

export function ExpensePaymentFields({
  suppliers,
  defaultDate,
}: {
  suppliers: { id: string; name: string }[]
  defaultDate: string
}) {
  const [method, setMethod] = useState<ExpenseMethod>('EFECTIVO')
  const onAccount = method === 'CUENTA_CORRIENTE'

  return (
    <>
      <label className="field">Fecha<input type="date" name="spent_on" defaultValue={defaultDate} required /></label>
      <label className="field">Concepto / n de factura<input name="concept" placeholder="Insumos, flete, n de factura…" required /></label>
      <label className="field">Monto<input name="amount" inputMode="decimal" placeholder="0,00" required /></label>
      <label className="field">Medio
        <select name="method" value={method} onChange={(event) => setMethod(event.target.value as ExpenseMethod)}>
          {METHODS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label className="field">Proveedor
        <select name="supplier_id" defaultValue="" required={onAccount}>
          <option value="">{onAccount ? 'Elegí un proveedor' : 'Sin proveedor'}</option>
          {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
        </select>
      </label>
      {onAccount && <p className="muted">Queda en la deuda del proveedor. El pago se anota después, en Proveedores.</p>}
    </>
  )
}
