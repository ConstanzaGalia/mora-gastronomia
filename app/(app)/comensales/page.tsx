import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DinerCalendar } from '@/components/diner-calendar'
import { DinerTable } from '@/components/diner-table'
import { EmptyState } from '@/components/empty-state'
import { FilterForm } from '@/components/filter-form'
import { PageHeader } from '@/components/page-header'
import { PrintLabelsBatchButton } from '@/components/print-labels-batch-button'
import { assertAccessView, canPickCompany, hasAccessView, resolveScopedCompanyId } from '@/lib/access'
import { dinerPeopleFilter, loadDiners } from '@/lib/diners'
import { businessToday } from '@/lib/format'
import { loadExtras } from '@/lib/kitchen'
import { assertRole, assertViandasSpace, requireSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export default async function ComensalesPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; empresa?: string; personas?: string; turno?: string; sector?: string; error?: string }>
}) {
  const { fecha, empresa, personas: personasParam, turno, sector, error } = await searchParams
  const session = await requireSession()
  assertRole(session, ['COMPANY_ADMIN', 'ORG_ADMIN', 'SPACE_ADMIN', 'SCOPED'])
  assertAccessView(session, 'comensales')
  if (session.primary.role !== 'COMPANY_ADMIN') assertViandasSpace(session)
  const date = validDate(fecha) ?? businessToday()
  const supabase = await createClient()
  const isCompanyAdmin = session.primary.role === 'COMPANY_ADMIN'
  const isScoped = session.primary.role === 'SCOPED'
  const showCompanyFilter = canPickCompany(session)
  const companies = isCompanyAdmin
    ? []
    : ((await supabase
        .from('companies')
        .select('id, nombre_comercial')
        .eq('business_space_id', session.spaceId)
        .eq('active', true)
        .order('nombre_comercial')).data ?? []).filter((company) =>
          !isScoped || session.accessCompanyIds.includes(company.id),
        )

  const companyId = isCompanyAdmin
    ? session.companyId
    : isScoped
      ? resolveScopedCompanyId(session, empresa)
      : companies.find((company) => company.id === empresa)?.id ?? companies[0]?.id ?? null
  if (!companyId) {
    return (
      <>
        <PageHeader eyebrow="COMENSALES" title="Informe del día" description="Elegí una empresa para ver qué pidió cada persona." />
        <EmptyState title="No hay empresas activas" description="Cuando haya una empresa en el espacio, el informe aparece acá." />
      </>
    )
  }

  const companyName = isCompanyAdmin
    ? (await supabase.from('companies').select('nombre_comercial').eq('id', companyId).maybeSingle()).data?.nombre_comercial ?? 'Tu empresa'
    : companies.find((company) => company.id === companyId)?.nombre_comercial ?? ''
  if (!isCompanyAdmin && !companies.some((company) => company.id === companyId)) notFound()

  const personas = dinerPeopleFilter(personasParam)
  
  // Obtener sectores para el filtro
  const { data: sectors } = await supabase
    .from('company_sectors')
    .select('id, name, sort_order')
    .eq('company_id', companyId)
    .order('sort_order')
  
  // Parsear filtros
  const mealShiftFilter = turno === 'MORNING' || turno === 'AFTERNOON' ? turno : null
  const sectorFilter = sector && sector !== 'todos' ? sector : null
  
  const report = await loadDiners(supabase, companyId, date, personas, mealShiftFilter, sectorFilter)
  const extras = await loadExtras(supabase, session.spaceId, date, companyId)
  const extraTotal = extras.reduce((sum, row) => sum + row.quantity, 0)
  const printQuery = new URLSearchParams({ fecha: date, empresa: companyId, personas })
  if (turno) printQuery.set('turno', turno)
  if (sector && sector !== 'todos') printQuery.set('sector', sector)
  const printHref = `/comensales/imprimir?${printQuery.toString()}`

  return (
    <>
      <PageHeader
        eyebrow="COMENSALES"
        title={companyName}
        description={[
          report.groups
            ? 'Agrupado por sector. Dentro de cada sector, por apellido.'
            : 'Ordenado por apellido y nombre.',
          report.mealShiftsEnabled ? 'Incluye turno de comida (mañana o tarde).' : null,
          'Cada columna es una categoría contratada.',
        ].filter(Boolean).join(' ')}
        action={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link className="outline-button" href={printHref}>Exportar PDF</Link>
            <PrintLabelsBatchButton
              labels={report.diners
                .filter(d => Object.keys(d.choices).length > 0 || d.selectionId)
                .map(d => ({
                  nombre: d.nombre,
                  apellido: d.apellido,
                  sector: report.groups?.find(g => g.diners.some(gd => gd.id === d.id))?.name,
                  empresa: companyName,
                  fecha: date,
                  turno: d.mealShift,
                  selections: report.categories
                    .filter(cat => Object.prototype.hasOwnProperty.call(d.choices, cat.id))
                    .map(cat => ({
                      category: cat.name,
                      option: d.choices[cat.id]
                    }))
                }))}
              companyName={companyName}
              date={date}
            />
          </div>
        }
      />
      <FilterForm className="form-row">
        <input type="hidden" name="fecha" value={date} />
        {showCompanyFilter && (
          <label className="field">
            Empresa
            <select name="empresa" defaultValue={companyId}>
              {companies.map((company) => <option key={company.id} value={company.id}>{company.nombre_comercial}</option>)}
            </select>
          </label>
        )}
        {!showCompanyFilter && !isCompanyAdmin && <input type="hidden" name="empresa" value={companyId} />}
        <label className="field">
          Personas
          <select name="personas" defaultValue={personas}>
            <option value="pidieron">Las que pidieron acá</option>
            <option value="todas">Todas las vigentes</option>
          </select>
        </label>
        {report.mealShiftsEnabled && (
          <label className="field">
            Turno
            <select name="turno" defaultValue={turno ?? ''}>
              <option value="">Todos</option>
              <option value="MORNING">Turno mañana</option>
              <option value="AFTERNOON">Turno tarde</option>
            </select>
          </label>
        )}
        {sectors && sectors.length > 0 && (
          <label className="field">
            Sector
            <select name="sector" defaultValue={sector ?? 'todos'}>
              <option value="todos">Todos</option>
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
              <option value="sin-sector">Sin sector</option>
            </select>
          </label>
        )}
      </FilterForm>
      {error && <p className="error-banner">{error}</p>}
      <DinerCalendar 
        date={date} 
        empresa={isCompanyAdmin || (isScoped && !showCompanyFilter) ? undefined : companyId} 
        personas={personas}
        turno={turno}
        sector={sector && sector !== 'todos' ? sector : undefined}
      />
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Personas</h2>
            <p className="muted">{report.diners.length === 1 ? '1 persona' : `${report.diners.length} personas`}</p>
          </div>
        </div>
        {report.diners.length === 0 ? (
          <EmptyState
            title={personas === 'pidieron' ? 'Nadie pidió para esta empresa en esa fecha.' : 'No hay personas activas'}
            description={personas === 'pidieron'
              ? 'Quienes pidieron en otra locación no entran. Cambiá a todas las vigentes para verlas.'
              : 'Las personas activas de la empresa en esa fecha aparecen acá, incluido el encargado.'}
          />
        ) : (
          <DinerTable
            categories={report.categories}
            diners={report.diners}
            groups={report.groups}
            searchable
            showMealShift={report.mealShiftsEnabled}
            cancelBack={isCompanyAdmin || isScoped ? undefined : `/comensales?${printQuery.toString()}`}
            companyId={companyId}
            companyName={companyName}
            date={date}
            showPrintButton={true}
          />
        )}
      </section>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Pedido grupal</h2>
            <p className="muted">
              {extraTotal === 0
                ? 'Sin cantidades extra. Si la empresa manda el pedido por WhatsApp, se carga en Pedidos por empresa.'
                : extraTotal === 1 ? '1 unidad extra del día.' : `${extraTotal} unidades extra del día.`}
            </p>
          </div>
          {!isCompanyAdmin && !isScoped && (
            <Link className="outline-button" href={`/pedidos-empresa?fecha=${date}&empresa=${companyId}`}>Cargar pedido</Link>
          )}
          {isScoped && hasAccessView(session, 'pedidos_empresa') && (
            <Link className="outline-button" href={`/pedidos-empresa?fecha=${date}&empresa=${companyId}`}>Ver pedido</Link>
          )}
        </div>
        {extras.length === 0 ? (
          <p className="muted">No hay pedido grupal cargado para esta fecha.</p>
        ) : (
          <div className="report-bars">
            {extras
              .sort((a, b) => a.category_sort_order - b.category_sort_order || a.option_name.localeCompare(b.option_name, 'es'))
              .map((row) => (
                <div className="report-row" key={`${row.category_name}-${row.option_name}`}>
                  <span>{row.category_name} · {row.option_name}</span>
                  <strong>{row.quantity}</strong>
                </div>
              ))}
          </div>
        )}
      </section>
    </>
  )
}

function validDate(value: string | undefined) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}
