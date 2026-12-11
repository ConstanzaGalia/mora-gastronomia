'use client'

import { useMemo, useState } from 'react'
import { saveClosures } from '@/lib/actions/calendar'
import { matchesSearch } from '@/lib/format'

type Day = { serviceDate: string; isServiceDay: boolean }
type Company = { id: string; nombre_comercial: string }

const ALL = '*'

export function ClosureForm({
  weekId,
  days,
  companies,
  closed,
}: {
  weekId: string
  days: Day[]
  companies: Company[]
  closed: string[]
}) {
  const serviceDays = days.filter((day) => day.isServiceDay)
  const [query, setQuery] = useState('')
  const closedKey = normalize(closed).join('\n')
  const [baseline, setBaseline] = useState(closedKey)
  const [marked, setMarked] = useState(() => new Set(normalize(closed)))
  if (baseline !== closedKey) {
    setBaseline(closedKey)
    setMarked(new Set(normalize(closed)))
  }
  const term = query.trim()
  const visible = useMemo(
    () => companies.filter((company) => matchesSearch(company.nombre_comercial, term)),
    [companies, term],
  )

  function setKey(key: string, on: boolean) {
    setMarked((current) => {
      const next = new Set(current)
      if (on) next.add(key)
      else next.delete(key)
      return next
    })
  }

  function toggleGlobal(serviceDate: string) {
    const key = closureKey(serviceDate, ALL)
    setMarked((current) => {
      const next = new Set(current)
      if (next.has(key)) {
        next.delete(key)
        return next
      }
      next.add(key)
      for (const company of companies) next.delete(closureKey(serviceDate, company.id))
      return next
    })
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Días sin menú</h2>
          <p className="muted">
            Marcá quién no trabaja ese día. El menú no se muestra a sus empleados ni al encargado.
            Si ya eligieron, esas elecciones se anulan y no vuelven al sacar la marca.
          </p>
        </div>
      </div>
      {companies.length === 0 || serviceDays.length === 0 ? (
        <p className="muted">Necesitás empresas activas y días de servicio para cerrar un día.</p>
      ) : (
        <form action={saveClosures} className="stack-form">
          <input type="hidden" name="week_id" value={weekId} />
          {[...marked].map((key) => <input key={key} type="hidden" name="closure" value={key} />)}
          <div className="extension-tools">
            <label className="field">
              Buscar empresa
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre" />
            </label>
            <p className="muted">{visible.length} de {companies.length}</p>
          </div>
          <div className="week-grid-scroll">
            <table className="week-grid extension-grid">
              <thead>
                <tr>
                  <th className="option-col">Empresa</th>
                  {serviceDays.map((day) => (
                    <th key={day.serviceDate}>
                      <div className="day-head">
                        <strong>{weekdayName(day.serviceDate)}</strong>
                        <span>{Number(day.serviceDate.slice(8, 10))}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th className="option-col">Todas las empresas</th>
                  {serviceDays.map((day) => {
                    const key = closureKey(day.serviceDate, ALL)
                    return (
                      <td key={day.serviceDate}>
                        <label className="check-line">
                          <input
                            type="checkbox"
                            checked={marked.has(key)}
                            aria-label={`Todas las empresas, ${weekdayName(day.serviceDate)}`}
                            onChange={() => toggleGlobal(day.serviceDate)}
                          />
                        </label>
                      </td>
                    )
                  })}
                </tr>
                {companies.map((company) => {
                  const shown = matchesSearch(company.nombre_comercial, term)
                  return (
                    <tr key={company.id} hidden={!shown}>
                      <th className="option-col">{company.nombre_comercial}</th>
                      {serviceDays.map((day) => {
                        const global = marked.has(closureKey(day.serviceDate, ALL))
                        const key = closureKey(day.serviceDate, company.id)
                        return (
                          <td key={day.serviceDate}>
                            <label className="check-line">
                              <input
                                type="checkbox"
                                checked={global || marked.has(key)}
                                disabled={global}
                                aria-label={`${company.nombre_comercial}, ${weekdayName(day.serviceDate)}`}
                                onChange={(event) => setKey(key, event.target.checked)}
                              />
                            </label>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {visible.length === 0 ? <p className="muted">Ninguna empresa coincide con esa búsqueda.</p> : null}
          <button className="outline-button" type="submit">Guardar días sin menú</button>
        </form>
      )}
    </section>
  )
}

function closureKey(serviceDate: string, companyId: string) {
  return `${serviceDate}|${companyId}`
}

function normalize(keys: string[]) {
  const marked = new Set(keys)
  for (const key of keys) {
    const [serviceDate, companyId] = key.split('|')
    if (companyId !== ALL) continue
    for (const other of [...marked]) {
      if (other.startsWith(`${serviceDate}|`) && other !== key) marked.delete(other)
    }
  }
  return [...marked].sort()
}

function weekdayName(isoDate: string) {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day, 15))
  return new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'America/Argentina/Tucuman' }).format(date).replace('.', '')
}
