'use client'

import { useState } from 'react'
import { saveCompanyExtras } from '@/lib/actions/choices'
import type { MealShift } from '@/lib/format'

type ExtraGroup = {
  id: string
  name: string
  options: {
    id: string
    name: string
    quantity: number
    morning?: number
    afternoon?: number
  }[]
}

export function ExtrasForm({
  date,
  dayId,
  groups,
  companyId,
  mealShiftsEnabled = false,
  submitLabel = 'Guardar extras',
}: {
  date: string
  dayId: string
  groups: ExtraGroup[]
  companyId?: string
  mealShiftsEnabled?: boolean
  submitLabel?: string
}) {
  return (
    <form action={saveCompanyExtras} className="extras-form">
      <input type="hidden" name="fecha" value={date} />
      <input type="hidden" name="calendar_day_id" value={dayId} />
      {companyId && <input type="hidden" name="company_id" value={companyId} />}
      {mealShiftsEnabled && <input type="hidden" name="meal_shifts" value="1" />}
      {groups.map((group) => (
        <section className="extras-group" key={group.id}>
          <h3>{group.name}</h3>
          {group.options.map((option) => (
            mealShiftsEnabled ? (
              <div className="extras-row extras-row-shifts" key={option.id}>
                <span>{option.name}</span>
                <div className="extras-shift-qty">
                  <ShiftQty groupId={group.id} optionId={option.id} shift="MORNING" defaultValue={option.morning ?? 0} />
                  <ShiftQty groupId={group.id} optionId={option.id} shift="AFTERNOON" defaultValue={option.afternoon ?? 0} />
                </div>
              </div>
            ) : (
              <label className="extras-row" key={option.id}>
                <span>{option.name}</span>
                <input type="hidden" name="option" value={`${group.id}|${option.id}`} />
                <ExtraStepper defaultValue={option.quantity} />
              </label>
            )
          ))}
        </section>
      ))}
      <button className="primary-button" type="submit">{submitLabel}</button>
    </form>
  )
}

function ShiftQty({
  groupId,
  optionId,
  shift,
  defaultValue,
}: {
  groupId: string
  optionId: string
  shift: MealShift
  defaultValue: number
}) {
  return (
    <div className="extras-shift">
      <span>{shift === 'MORNING' ? 'Mañana' : 'Tarde'}</span>
      <input type="hidden" name="option" value={`${groupId}|${optionId}`} />
      <input type="hidden" name="meal_shift" value={shift} />
      <ExtraStepper defaultValue={defaultValue} />
    </div>
  )
}

function ExtraStepper({ defaultValue }: { defaultValue: number }) {
  const [value, setValue] = useState(Math.max(0, defaultValue))

  return (
    <div className="extras-stepper">
      <button type="button" aria-label="Restar" onClick={() => setValue((current) => Math.max(0, current - 1))}>−</button>
      <input
        name="quantity"
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value)
          setValue(Number.isFinite(next) && next >= 0 ? Math.floor(next) : 0)
        }}
      />
      <button type="button" aria-label="Sumar" onClick={() => setValue((current) => current + 1)}>+</button>
    </div>
  )
}
