import { CancelMenuButton } from '@/components/cancel-menu-button'
import { EmptyState } from '@/components/empty-state'
import { ExtrasForm } from '@/components/extras-form'
import { FilterForm } from '@/components/filter-form'
import { PageHeader } from '@/components/page-header'
import { saveEmployeeChoice } from '@/lib/actions/choices'
import { companyAdminCanCancelMenu, dashboardFocusDate, formatDay, mealShiftLabel, type MealShift } from '@/lib/format'
import { extraQtyForOption } from '@/lib/kitchen'
import { buildMenuGroups, celiacOptionName, filterMenuByCeliac } from '@/lib/menu'
import { assertRole, assertViandasSpace, requireSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export default async function EleccionesPage({ searchParams }: { searchParams: Promise<{ fecha?: string; error?: string }> }) {
  const { fecha, error } = await searchParams
  const session = await requireSession()
  assertRole(session, ['COMPANY_ADMIN', 'ORG_ADMIN', 'SPACE_ADMIN'])
  if (session.primary.role !== 'COMPANY_ADMIN') assertViandasSpace(session)
  const date = fecha || dashboardFocusDate()
  const supabase = await createClient()

  if (session.primary.role !== 'COMPANY_ADMIN' || !session.companyId) {
    let query = supabase
      .from('v_selection_details')
      .select('selection_id, dni, nombre, apellido, company_name, category_name, option_name, option_is_celiac, status, category_sort_order, meal_shift')
      .eq('service_date', date)
      .order('apellido')
    query = query.eq('business_space_id', session.spaceId)
    const { data } = await query
    const grouped = groupSelections(data ?? [])
    return (
      <>
        <PageHeader eyebrow="ELECCIONES" title="Qué eligió cada persona" description="El detalle respeta la empresa de esa fecha, aunque después la persona cambie." />
        <DateForm date={date} />
        {error && <p className="error-banner">{error}</p>}
        {grouped.length === 0 ? <EmptyState title={`Sin elecciones el ${formatDay(date)}`} description="Cuando haya menú publicado y la gente elija, aparece acá." /> : (
          <SelectionTable rows={grouped} showCompany />
        )}
      </>
    )
  }

  const companyId = session.companyId
  const [{ data: members }, { data: companyRow }] = await Promise.all([
    supabase
      .from('memberships')
      .select('id, user_id, role, started_at, ended_at, status, profiles!memberships_user_id_fkey(nombre, apellido, dni, is_celiac)')
      .eq('company_id', companyId)
      .in('role', ['EMPLOYEE', 'COMPANY_ADMIN'])
      .eq('status', 'ACTIVE')
      .lte('started_at', date)
      .or(`ended_at.is.null,ended_at.gte.${date}`),
    supabase.from('companies').select('meal_shifts_enabled').eq('id', companyId).maybeSingle(),
  ])
  const mealShiftsEnabled = Boolean(companyRow?.meal_shifts_enabled)

  const { data: day } = await supabase
    .from('calendar_days')
    .select('id, is_service_day, calendar_weeks!inner(status)')
    .eq('business_space_id', session.spaceId)
    .eq('service_date', date)
    .maybeSingle()
  const dayId = day?.is_service_day && day.calendar_weeks.status === 'PUBLISHED' ? day.id : null

  const [{ data: details }, { data: availability }, { data: enabled }, { data: extras }, { data: windowOpen }, { data: closed }] = await Promise.all([
    supabase
      .from('v_selection_details')
      .select('selection_id, employee_id, category_name, option_name, option_is_celiac, status, category_sort_order, meal_shift')
      .eq('service_date', date)
      .eq('company_id', companyId)
      .eq('status', 'SUBMITTED'),
    dayId
      ? supabase.from('daily_availability').select('category_id, option_id, sort_order, gastronomic_categories(name, sort_order), gastronomic_options(name, active, is_celiac)').eq('calendar_day_id', dayId)
      : Promise.resolve({ data: [] }),
    supabase.from('company_gastronomic_categories').select('category_id').eq('company_id', companyId).eq('active', true),
    dayId
      ? supabase.from('company_day_extras').select('option_id, quantity, meal_shift').eq('calendar_day_id', dayId).eq('company_id', companyId)
      : Promise.resolve({ data: [] }),
    dayId
      ? supabase.rpc('selection_window_open', { p_calendar_day_id: dayId, p_company_id: companyId })
      : Promise.resolve({ data: false }),
    supabase.rpc('menu_day_is_closed', { p_service_date: date, p_company_id: companyId }),
  ])
  const menuClosed = Boolean(closed)

  const enabledIds = new Set((enabled ?? []).map((row) => row.category_id))
  const menu = buildMenuGroups(availability ?? [], enabledIds)
  const extrasMenu = filterMenuByCeliac(menu, false)
  const regularMenu = filterMenuByCeliac(menu, false)
  const celiacMenu = filterMenuByCeliac(menu, true)
  const chosenByEmployee = new Map<string, string[]>()
  const selectionByEmployee = new Map<string, string>()
  const shiftByEmployee = new Map<string, MealShift | null>()
  for (const row of details ?? []) {
    if (!row.employee_id) continue
    if (row.selection_id) selectionByEmployee.set(row.employee_id, row.selection_id)
    if (!shiftByEmployee.has(row.employee_id)) {
      shiftByEmployee.set(
        row.employee_id,
        row.meal_shift === 'MORNING' || row.meal_shift === 'AFTERNOON' ? row.meal_shift : null,
      )
    }
    const items = chosenByEmployee.get(row.employee_id) ?? []
    if (row.category_name && row.option_name) {
      items.push(`${row.category_name}: ${celiacOptionName(row.option_name, Boolean(row.option_is_celiac))}`)
    }
    chosenByEmployee.set(row.employee_id, items)
  }
  const extraRows = extras ?? []
  const extraTotal = extraRows.reduce((sum, row) => sum + Number(row.quantity), 0)
  const open = Boolean(windowOpen)
  const canCancel = companyAdminCanCancelMenu(date)
  const back = `/elecciones?fecha=${date}`
  const seen = new Set<string>()
  const people = [...(members ?? [])]
    .sort((a, b) => Number(a.role !== 'EMPLOYEE') - Number(b.role !== 'EMPLOYEE'))
    .flatMap((member) => {
      if (seen.has(member.user_id)) return []
      seen.add(member.user_id)
      const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles
      return [{
        membershipId: member.id,
        userId: member.user_id,
        name: `${profile?.apellido ?? ''}, ${profile?.nombre ?? ''}`.replace(/^, /, ''),
        dni: profile?.dni ?? '',
        isCeliac: Boolean(profile?.is_celiac),
        menu: Boolean(profile?.is_celiac) ? celiacMenu : regularMenu,
        items: chosenByEmployee.get(member.user_id) ?? [],
        selectionId: selectionByEmployee.get(member.user_id) ?? null,
        mealShift: shiftByEmployee.get(member.user_id) ?? null,
      }]
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))

  return (
    <>
      <PageHeader
        eyebrow="ELECCIONES"
        title="Qué eligió cada persona"
        description={menuClosed ? 'Ese día no hay menú para tu empresa.' : 'Si alguien no eligió y el plazo está abierto, podés elegir por esa persona. Hasta las 9 del día del servicio podés anular un menú; no se puede volver a cargar después del cierre. Los extras se facturan aparte.'}
      />
      <DateForm date={date} />
      {error && <p className="error-banner">{error}</p>}
      {menuClosed ? <EmptyState title={`Sin menú el ${formatDay(date)}`} description="Ese día no hay menú para tu empresa." /> : !dayId ? <EmptyState title={`Sin menú el ${formatDay(date)}`} description="Ese día no está publicado como día de servicio." /> : (
        <>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>{formatDay(date)}</h2>
                <p className="muted">{
                  open
                    ? 'El plazo está abierto. Quien ya eligió no se puede cambiar desde acá, pero sí anularlo.'
                    : canCancel
                      ? 'El plazo para elegir ya cerró. Hasta las 9 podés anular un menú.'
                      : 'El plazo está cerrado. Solo podés mirar.'
                }</p>
              </div>
            </div>
            {people.length === 0 ? <EmptyState title="No hay personas activas" description="Las personas activas de la empresa aparecen acá, incluido el encargado." /> : (
              <div className="choice-list">
                {people.map((person) => (
                  <article className="choice-person" key={person.membershipId}>
                    <div>
                      <strong className="person-name">
                        {person.name || 'Sin nombre'}
                        {person.isCeliac ? <span className="status-badge gold">Celíaco</span> : null}
                      </strong>
                      <span>{person.dni}</span>
                    </div>
                    {person.items.length > 0 ? (
                      <div className="choice-chosen">
                        <p>
                          {mealShiftsEnabled ? `${mealShiftLabel(person.mealShift)} · ` : ''}
                          {person.items.join(' · ')}
                        </p>
                        {canCancel && person.selectionId && (
                          <CancelMenuButton selectionId={person.selectionId} personName={person.name || 'Sin nombre'} back={back} />
                        )}
                      </div>
                    ) : open ? (
                      person.menu.length === 0 ? (
                        <p className="muted">
                          {person.isCeliac ? 'Hoy no hay opciones aptas para celíacos.' : 'No hay menú para esta persona.'}
                        </p>
                      ) : (
                      <form action={saveEmployeeChoice} className="choice-form">
                        <input type="hidden" name="fecha" value={date} />
                        <input type="hidden" name="membership_id" value={person.membershipId} />
                        <input type="hidden" name="calendar_day_id" value={dayId} />
                        {mealShiftsEnabled && (
                          <label className="field">
                            Turno
                            <select name="meal_shift" defaultValue="" required>
                              <option value="">Elegí turno</option>
                              <option value="MORNING">Turno mañana</option>
                              <option value="AFTERNOON">Turno tarde</option>
                            </select>
                          </label>
                        )}
                        {person.menu.filter((group) => !group.optional).map((group) => (
                          <span key={group.id}>
                            <input type="hidden" name="required_category" value={group.id} />
                            <input type="hidden" name="required_name" value={group.name} />
                          </span>
                        ))}
                        {person.menu.filter((group) => group.optional).map((group) => (
                          <input key={group.id} type="hidden" name="optional_name" value={group.name} />
                        ))}
                        {person.menu.map((group) => (
                          <label className="field" key={group.id}>
                            {group.name}{group.optional ? ' · opcional' : ''}
                            <select name="item" defaultValue="" required={!group.optional}>
                              <option value="">{group.optional ? 'Sin elegir' : 'Elegí'}</option>
                              {group.options.map((option) => (
                                <option key={option.id} value={`${group.id}|${option.id}`}>{option.name}</option>
                              ))}
                            </select>
                          </label>
                        ))}
                        <button className="outline-button" type="submit">Elegir</button>
                      </form>
                      )
                    ) : <p className="muted">No eligió.</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
          {(extrasMenu.length > 0 || extraTotal > 0) && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Extras</h2>
                  <p className="muted">
                    {mealShiftsEnabled
                      ? 'Cantidades extra por turno, además de lo que eligió cada persona. Las bandejas extra se facturan aparte.'
                      : 'Cantidades además de lo que eligió cada persona. Las bandejas extra se facturan aparte.'}
                  </p>
                </div>
              </div>
              {open && extrasMenu.length > 0 ? (
                <ExtrasForm
                  date={date}
                  dayId={dayId}
                  mealShiftsEnabled={mealShiftsEnabled}
                  groups={extrasMenu.map((group) => ({
                    id: group.id,
                    name: group.name,
                    options: group.options.map((option) => ({
                      id: option.id,
                      name: celiacOptionName(option.name, option.isCeliac),
                      quantity: extraQtyForOption(extraRows, option.id),
                      morning: extraQtyForOption(extraRows, option.id, 'MORNING'),
                      afternoon: extraQtyForOption(extraRows, option.id, 'AFTERNOON'),
                    })),
                  }))}
                />
              ) : (
                <div className="report-bars">
                  {extraTotal === 0
                    ? <p className="muted">No hay extras cargados.</p>
                    : extraRows
                      .filter((row) => Number(row.quantity) > 0)
                      .map((row) => {
                        const option = menu.flatMap((group) => group.options.map((item) => ({ group: group.name, ...item }))).find((item) => item.id === row.option_id)
                        return (
                          <div className="report-row" key={`${row.option_id}-${row.meal_shift ?? 'none'}`}>
                            <span>
                              {option ? `${option.group} · ${celiacOptionName(option.name, option.isCeliac)}` : 'Extra'}
                              {mealShiftsEnabled ? ` · ${mealShiftLabel(row.meal_shift)}` : ''}
                            </span>
                            <strong>{row.quantity}</strong>
                          </div>
                        )
                      })}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </>
  )
}

function DateForm({ date }: { date: string }) {
  return (
    <FilterForm className="form-row">
      <label className="field">Fecha<input type="date" name="fecha" defaultValue={date} /></label>
    </FilterForm>
  )
}

function SelectionTable({ rows, showCompany }: { rows: GroupedSelection[]; showCompany: boolean }) {
  return (
    <section className="panel">
      <div className="table-wrap">
        <table>
          <thead><tr><th>PERSONA</th><th>DNI</th>{showCompany && <th>EMPRESA</th>}<th>ELECCIÓN</th><th>ESTADO</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.dni}-${row.company}`}>
                <td>{row.name}</td>
                <td>{row.dni}</td>
                {showCompany && <td>{row.company}</td>}
                <td>{row.items.join(' · ') || '—'}</td>
                <td>{row.status === 'CANCELLED' ? 'Anulada' : 'Enviada'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

type GroupedSelection = { name: string; dni: string; company: string; items: string[]; status: string }

function groupSelections(data: {
  selection_id: string | null
  dni: string | null
  nombre: string | null
  apellido: string | null
  company_name: string | null
  category_name: string | null
  option_name: string | null
  option_is_celiac?: boolean | null
  status: string | null
  category_sort_order: number | null
  meal_shift: MealShift | null
}[]) {
  const grouped = new Map<string, GroupedSelection & { sort: number[]; mealShift: MealShift | null }>()
  for (const row of data) {
    const key = row.selection_id ?? `${row.dni}-${row.company_name}`
    const current = grouped.get(key) ?? {
      name: `${row.apellido ?? ''}, ${row.nombre ?? ''}`.trim(),
      dni: row.dni ?? '',
      company: row.company_name ?? '',
      items: [],
      status: row.status ?? '',
      sort: [],
      mealShift: row.meal_shift === 'MORNING' || row.meal_shift === 'AFTERNOON' ? row.meal_shift : null,
    }
    if (row.category_name && row.option_name) {
      current.items.push(`${row.category_name}: ${celiacOptionName(row.option_name, Boolean(row.option_is_celiac))}`)
      current.sort.push(row.category_sort_order ?? 0)
    }
    grouped.set(key, current)
  }
  return [...grouped.values()].map(({ sort, mealShift, ...row }) => {
    const ordered = row.items
      .map((item, index) => ({ item, sort: sort[index] ?? 0 }))
      .sort((a, b) => a.sort - b.sort)
      .map((entry) => entry.item)
    return {
      ...row,
      items: mealShift ? [mealShiftLabel(mealShift), ...ordered] : ordered,
    }
  })
}
