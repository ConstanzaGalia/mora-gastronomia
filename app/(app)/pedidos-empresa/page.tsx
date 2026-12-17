import { DinerCalendar } from '@/components/diner-calendar'
import { EmptyState } from '@/components/empty-state'
import { ExtrasForm } from '@/components/extras-form'
import { FilterForm } from '@/components/filter-form'
import { PageHeader } from '@/components/page-header'
import { assertAccessView, canPickCompany, resolveScopedCompanyId } from '@/lib/access'
import { dashboardFocusDate, formatDay, mealShiftLabel } from '@/lib/format'
import { extraQtyForOption } from '@/lib/kitchen'
import { buildMenuGroups, celiacOptionName, filterMenuByCeliac } from '@/lib/menu'
import { assertRole, assertViandasSpace, requireSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export default async function PedidosEmpresaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; empresa?: string; error?: string }>
}) {
  const { fecha, empresa, error } = await searchParams
  const session = await requireSession()
  assertRole(session, ['ORG_ADMIN', 'SPACE_ADMIN', 'SCOPED'])
  assertAccessView(session, 'pedidos_empresa')
  assertViandasSpace(session)
  const isScoped = session.primary.role === 'SCOPED'
  const showCompanyFilter = canPickCompany(session)
  const canEdit = !isScoped
  const date = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : dashboardFocusDate()
  const supabase = await createClient()
  const { data: companies } = await supabase
    .from('companies')
    .select('id, nombre_comercial')
    .eq('business_space_id', session.spaceId)
    .eq('active', true)
    .order('nombre_comercial')
  const companyList = (companies ?? []).filter((company) => !isScoped || session.accessCompanyIds.includes(company.id))
  const companyId = isScoped
    ? resolveScopedCompanyId(session, empresa)
    : companyList.find((company) => company.id === empresa)?.id ?? companyList[0]?.id ?? null
  const companyName = companyList.find((company) => company.id === companyId)?.nombre_comercial ?? ''

  if (!companyId) {
    return (
      <>
        <PageHeader
          eyebrow="PEDIDOS POR EMPRESA"
          title="Pedido grupal"
          description="Para empresas que no eligen por DNI: cargá acá lo que mandaron por WhatsApp, plato por plato."
        />
        <EmptyState title="No hay empresas activas" description="Cuando haya una empresa en el espacio, podés cargar el pedido acá." />
      </>
    )
  }

  const { data: day } = await supabase
    .from('calendar_days')
    .select('id, is_service_day, calendar_weeks!inner(status)')
    .eq('business_space_id', session.spaceId)
    .eq('service_date', date)
    .maybeSingle()
  const week = Array.isArray(day?.calendar_weeks) ? day.calendar_weeks[0] : day?.calendar_weeks
  const dayId = day?.is_service_day && week?.status === 'PUBLISHED' ? day.id : null

  const [{ data: availability }, { data: enabled }, { data: extras }, { data: closed }, { data: companyMeta }] = await Promise.all([
    dayId
      ? supabase.from('daily_availability').select('category_id, option_id, sort_order, gastronomic_categories(name, sort_order), gastronomic_options(name, active, is_celiac)').eq('calendar_day_id', dayId)
      : Promise.resolve({ data: [] }),
    supabase.from('company_gastronomic_categories').select('category_id').eq('company_id', companyId).eq('active', true),
    dayId
      ? supabase.from('company_day_extras').select('option_id, quantity, meal_shift').eq('calendar_day_id', dayId).eq('company_id', companyId)
      : Promise.resolve({ data: [] }),
    supabase.rpc('menu_day_is_closed', { p_service_date: date, p_company_id: companyId }),
    supabase.from('companies').select('meal_shifts_enabled').eq('id', companyId).maybeSingle(),
  ])
  const menuClosed = Boolean(closed)
  const mealShiftsEnabled = Boolean(companyMeta?.meal_shifts_enabled)

  const enabledIds = new Set((enabled ?? []).map((row) => row.category_id))
  const menu = buildMenuGroups(availability ?? [], enabledIds)
  const extrasMenu = filterMenuByCeliac(menu, false)
  const extraRows = extras ?? []
  const loaded = extrasMenu.flatMap((group) => {
    if (mealShiftsEnabled) {
      return (['MORNING', 'AFTERNOON'] as const).flatMap((shift) =>
        group.options.flatMap((option) => {
          const quantity = extraQtyForOption(extraRows, option.id, shift)
          if (quantity <= 0) return []
          return [{
            category: group.name,
            name: celiacOptionName(option.name, option.isCeliac),
            quantity,
            shift,
          }]
        }),
      )
    }
    return group.options.flatMap((option) => {
      const quantity = extraQtyForOption(extraRows, option.id)
      if (quantity <= 0) return []
      return [{ category: group.name, name: celiacOptionName(option.name, option.isCeliac), quantity, shift: null as string | null }]
    })
  })
  const total = loaded.reduce((sum, row) => sum + row.quantity, 0)

  return (
    <>
      <PageHeader
        eyebrow="PEDIDOS POR EMPRESA"
        title={companyName}
        description="Para empresas que no eligen por DNI: cargá acá lo que mandaron por WhatsApp, plato por plato. Entra en Reportes como extras."
      />
      <div className="report-filters">
        <DinerCalendar date={date} empresa={isScoped && !showCompanyFilter ? undefined : companyId} path="/pedidos-empresa" />
        {showCompanyFilter ? (
          <FilterForm className="form-row">
            <input type="hidden" name="fecha" value={date} />
            <label className="field">
              Empresa
              <select name="empresa" defaultValue={companyId}>
                {companyList.map((company) => <option key={company.id} value={company.id}>{company.nombre_comercial}</option>)}
              </select>
            </label>
          </FilterForm>
        ) : null}
      </div>
      {error && <p className="error-banner">{error}</p>}
      {!dayId ? (
        <EmptyState title={`Sin menú el ${formatDay(date)}`} description="Ese día no está publicado como día de servicio." />
      ) : menuClosed ? (
        <EmptyState title={`Sin menú el ${formatDay(date)}`} description="Este día está cerrado para esta empresa. No se pueden cargar pedidos." />
      ) : menu.length === 0 ? (
        <EmptyState title="Sin categorías habilitadas" description="Habilitá bandeja, postre o bebida en la ficha de la empresa." />
      ) : (
        <>
          {canEdit && extrasMenu.length > 0 ? (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Pedido grupal</h2>
                  <p className="muted">
                    {mealShiftsEnabled
                      ? `Cantidades por plato y turno del menú de ${formatDay(date)}. Si la empresa también tiene elecciones individuales, esto se suma aparte.`
                      : `Cantidades por plato del menú de ${formatDay(date)}. Si la empresa también tiene elecciones individuales, esto se suma aparte.`}
                  </p>
                </div>
              </div>
              <ExtrasForm
                date={date}
                dayId={dayId}
                companyId={companyId}
                mealShiftsEnabled={mealShiftsEnabled}
                submitLabel="Guardar pedido"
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
            </section>
          ) : null}
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Resumen</h2>
                <p className="muted">{total === 0 ? 'Todavía no hay cantidades.' : total === 1 ? '1 unidad cargada.' : `${total} unidades cargadas.`}</p>
              </div>
            </div>
            {loaded.length === 0 ? (
              <p className="muted">{canEdit ? 'Cuando guardes el pedido, el detalle aparece acá y en Reportes.' : 'No hay pedido grupal cargado para esta fecha.'}</p>
            ) : (
              <div className="report-bars">
                {loaded.map((row) => (
                  <div className="report-row" key={`${row.category}-${row.name}-${row.shift ?? 'none'}`}>
                    <span>{row.category} · {row.name}{mealShiftsEnabled && row.shift ? ` · ${mealShiftLabel(row.shift)}` : ''}</span>
                    <strong>{row.quantity}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
