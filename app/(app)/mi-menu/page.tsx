import { EmptyState } from '@/components/empty-state'
import { MenuWeek, type MenuCompany, type MenuRow, type MenuWeekDay, type MenuWeekGroup } from '@/components/menu-day'
import { PageHeader } from '@/components/page-header'
import { addDays, businessToday, mondayOf, type MealShift } from '@/lib/format'
import { celiacOptionName, menuLegend } from '@/lib/menu'
import { assertRole, requireSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export default async function MiMenuPage() {
  const session = await requireSession()
  assertRole(session, ['EMPLOYEE', 'COMPANY_ADMIN'])
  const supabase = await createClient()
  const today = businessToday()
  const start = mondayOf(today)
  const end = addDays(start, 11)

  const { data: days } = await supabase
    .from('calendar_days')
    .select('service_date, is_service_day, calendar_weeks!inner(status)')
    .eq('business_space_id', session.spaceId)
    .eq('calendar_weeks.status', 'PUBLISHED')
    .gte('service_date', start)
    .lte('service_date', end)
    .order('service_date')

  const companyIds = [...new Set(
    session.roles
      .filter((role) => (role.role === 'EMPLOYEE' || role.role === 'COMPANY_ADMIN') && role.company_id)
      .map((role) => role.company_id as string),
  )]

  const serviceDays = (days ?? []).filter((day) => day.is_service_day)
  const menus = await Promise.all(serviceDays.map(async (day) => {
    const { data } = await supabase.rpc('get_my_menu', { p_service_date: day.service_date })
    const companies = groupByCompany(data ?? [])
    const closed = companies.length === 0 && companyIds.length > 0 && await dayClosedForEveryCompany(supabase, day.service_date, companyIds)
    return { serviceDate: day.service_date, companies, closed }
  }))
  const [{ data: selections }, { data: selectionDetails }] = await Promise.all([
    supabase
      .from('employee_selections')
      .select('id, service_date, company_id, status')
      .eq('employee_id', session.userId)
      .eq('status', 'SUBMITTED')
      .gte('service_date', start)
      .lte('service_date', end),
    supabase
      .from('v_selection_details')
      .select('service_date, category_name, option_name, option_is_celiac, category_sort_order, meal_shift')
      .eq('employee_id', session.userId)
      .eq('status', 'SUBMITTED')
      .gte('service_date', start)
      .lte('service_date', end),
  ])

  const selectionByDate = new Map((selections ?? []).map((row) => [row.service_date, row]))
  const chosenByDate = new Map<string, { items: { category: string; option: string; sort: number }[]; mealShift: MealShift | null }>()
  for (const row of selectionDetails ?? []) {
    if (!row.service_date) continue
    const current = chosenByDate.get(row.service_date) ?? {
      items: [],
      mealShift: row.meal_shift === 'MORNING' || row.meal_shift === 'AFTERNOON' ? row.meal_shift : null,
    }
    if (row.category_name && row.option_name) {
      current.items.push({
        category: row.category_name,
        option: celiacOptionName(row.option_name, Boolean(row.option_is_celiac)),
        sort: row.category_sort_order ?? 0,
      })
    }
    chosenByDate.set(row.service_date, current)
  }
  const weeks = groupWeeks(menus.flatMap((menu) => {
    if (menu.companies.length === 0 && !menu.closed) return []
    return [{
      serviceDate: menu.serviceDate,
      companies: menu.companies,
      closed: menu.closed,
      selectionId: menu.closed ? null : selectionByDate.get(menu.serviceDate)?.id ?? null,
      selectionCompanyId: menu.closed ? null : selectionByDate.get(menu.serviceDate)?.company_id ?? null,
      chosenItems: menu.closed ? [] : chosenByDate.get(menu.serviceDate)?.items ?? [],
      chosenMealShift: menu.closed ? null : chosenByDate.get(menu.serviceDate)?.mealShift ?? null,
    }]
  }))

  const [{ data: enabled }, { data: extensions }, { data: profile }] = await Promise.all([
    companyIds.length
      ? supabase
          .from('company_gastronomic_categories')
          .select('category_id')
          .in('company_id', companyIds)
          .eq('active', true)
      : Promise.resolve({ data: [] }),
    companyIds.length
      ? supabase
          .from('day_company_extensions')
          .select('calendar_day_id')
          .in('company_id', companyIds)
          .limit(1)
      : Promise.resolve({ data: [] }),
    supabase.from('profiles').select('is_celiac').eq('id', session.userId).maybeSingle(),
  ])
  const enabledIds = [...new Set((enabled ?? []).map((row) => row.category_id))]
  const { data: categoryRows } = enabledIds.length
    ? await supabase.from('gastronomic_categories').select('name, sort_order').in('id', enabledIds)
    : { data: [] }
  const categories = (categoryRows ?? []).map((category) => ({ name: category.name, sortOrder: category.sort_order }))
  const isCeliac = Boolean(profile?.is_celiac)
  const description = [
    isCeliac ? 'Menú para celíacos.' : null,
    weeks.length ? 'Los días en verde ya están confirmados.' : null,
    menuLegend(categories, { hasExtension: (extensions ?? []).length > 0 }),
  ].filter(Boolean).join(' ')

  return (
    <>
      <PageHeader
        eyebrow="MI ESPACIO"
        title="Mi menú"
        description={description}
      />
      {weeks.length === 0 ? (
        <EmptyState title="No hay un menú publicado" description="Cuando Mora publique la semana, vas a poder elegir acá." />
      ) : (
        <MenuWeek weeks={weeks} today={today} isCeliac={isCeliac} />
      )}
    </>
  )
}

async function dayClosedForEveryCompany(
  supabase: Awaited<ReturnType<typeof createClient>>,
  serviceDate: string,
  companyIds: string[],
) {
  const flags = await Promise.all(companyIds.map(async (companyId) => {
    const { data } = await supabase.rpc('menu_day_is_closed', {
      p_service_date: serviceDate,
      p_company_id: companyId,
    })
    return Boolean(data)
  }))
  return flags.every(Boolean)
}

function groupWeeks(days: MenuWeekDay[]): MenuWeekGroup[] {
  const grouped = new Map<string, MenuWeekDay[]>()
  for (const day of days) {
    const start = mondayOf(day.serviceDate)
    grouped.set(start, [...(grouped.get(start) ?? []), day])
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([start, weekDays]) => ({
      start,
      days: [...weekDays].sort((left, right) => left.serviceDate.localeCompare(right.serviceDate)),
    }))
}

function groupByCompany(rows: (MenuRow & {
  company_id: string
  company_name: string
  meal_shifts_enabled: boolean
  selected_meal_shift: MealShift | null
})[]): MenuCompany[] {
  const grouped = new Map<string, MenuCompany>()
  for (const row of rows) {
    const company = grouped.get(row.company_id) ?? {
      companyId: row.company_id,
      companyName: row.company_name,
      mealShiftsEnabled: Boolean(row.meal_shifts_enabled),
      selectedMealShift: row.selected_meal_shift === 'MORNING' || row.selected_meal_shift === 'AFTERNOON'
        ? row.selected_meal_shift
        : null,
      rows: [],
    }
    company.rows.push({
      calendar_day_id: row.calendar_day_id,
      category_id: row.category_id,
      category_name: row.category_name,
      category_sort_order: row.category_sort_order,
      option_id: row.option_id,
      option_name: row.option_name,
      option_sort_order: row.option_sort_order,
      deadline: row.deadline,
      window_open: row.window_open,
      is_selected: row.is_selected,
    })
    grouped.set(row.company_id, company)
  }
  return [...grouped.values()].sort((left, right) => left.companyName.localeCompare(right.companyName, 'es'))
}
