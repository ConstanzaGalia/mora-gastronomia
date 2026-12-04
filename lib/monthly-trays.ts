import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { monthRange, type MealShift } from '@/lib/format'

type Client = SupabaseClient<Database>

export type MonthlyTrayDay = {
  serviceDate: string
  mealShift: MealShift | null
  /** Cantidad de ese día. Las elecciones de personas cuentan 1; las extras pueden ser más. */
  quantity?: number
}

export type MonthlyTrayExtras = {
  total: number
  days: MonthlyTrayDay[]
}

export type MonthlyTrayEmployee = {
  id: string
  apellido: string
  nombre: string
  dni: string
  sector: string
  total: number
  morning: number
  afternoon: number
  days: MonthlyTrayDay[]
}

export type MonthlyTrayReport = {
  companyName: string
  mealShiftsEnabled: boolean
  employees: MonthlyTrayEmployee[]
  extras: MonthlyTrayExtras
  /** Empleados más bandejas extra de la empresa. */
  total: number
  morningTotal: number
  afternoonTotal: number
}

function shortDay(isoDate: string) {
  const [, month, day] = isoDate.slice(0, 10).split('-')
  return `${Number(day)}/${Number(month)}`
}

function shiftWord(shift: MealShift | null) {
  if (shift === 'MORNING') return 'mañana'
  if (shift === 'AFTERNOON') return 'tarde'
  return ''
}

export function trayQuantity(day: MonthlyTrayDay) {
  return day.quantity && day.quantity > 0 ? day.quantity : 1
}

export function formatTrayDayLabel(day: MonthlyTrayDay, withShift: boolean) {
  const base = shortDay(day.serviceDate)
  const quantity = trayQuantity(day)
  const amount = quantity > 1 ? ` ×${quantity}` : ''
  if (!withShift) return `${base}${amount}`
  const shift = shiftWord(day.mealShift)
  return shift ? `${base} ${shift}${amount}` : `${base}${amount}`
}

export function formatTrayDaysSummary(days: MonthlyTrayDay[]) {
  const trays = days.reduce((sum, day) => sum + trayQuantity(day), 0)
  const dayLabel = days.length === 1 ? '1 día' : `${days.length} días`
  if (trays === days.length) return dayLabel
  const trayLabel = trays === 1 ? '1 bandeja' : `${trays} bandejas`
  return `${trayLabel} · ${dayLabel}`
}

export function formatTrayDaysList(days: MonthlyTrayDay[], withShift: boolean) {
  return days.map((day) => formatTrayDayLabel(day, withShift)).join(', ')
}

export type TrayMonthCell =
  | { kind: 'pad'; key: string }
  | { kind: 'day'; key: string; day: number; ordered: boolean; mealShift: MealShift | null; quantity: number }

/** Celdas Lun→Dom del mes para el mini calendario del informe. */
export function buildTrayMonthCells(month: string, days: MonthlyTrayDay[]): TrayMonthCell[] {
  const { end } = monthRange(month)
  const lastDay = Number(end.slice(8, 10))
  const [year, monthNumber] = month.split('-').map(Number)
  // Lunes = 0 … Domingo = 6
  const firstWeekday = (new Date(Date.UTC(year, monthNumber - 1, 1, 15)).getUTCDay() + 6) % 7
  const byDate = new Map(days.map((day) => [day.serviceDate, day]))
  const cells: TrayMonthCell[] = []
  for (let index = 0; index < firstWeekday; index += 1) {
    cells.push({ kind: 'pad', key: `pad-${index}` })
  }
  for (let day = 1; day <= lastDay; day += 1) {
    const iso = `${month}-${String(day).padStart(2, '0')}`
    const found = byDate.get(iso)
    cells.push({
      kind: 'day',
      key: iso,
      day,
      ordered: Boolean(found),
      mealShift: found?.mealShift ?? null,
      quantity: found ? trayQuantity(found) : 0,
    })
  }
  return cells
}

export async function loadMonthlyTrays(
  supabase: Client,
  spaceId: string,
  companyId: string,
  month: string,
): Promise<MonthlyTrayReport> {
  const { start, end } = monthRange(month)

  const [{ data: company }, { data: bandeja }] = await Promise.all([
    supabase
      .from('companies')
      .select('nombre_comercial, meal_shifts_enabled')
      .eq('id', companyId)
      .maybeSingle(),
    supabase
      .from('gastronomic_categories')
      .select('id')
      .eq('business_space_id', spaceId)
      .eq('slug', 'bandeja')
      .maybeSingle(),
  ])

  const companyName = company?.nombre_comercial ?? 'Empresa'
  const mealShiftsEnabled = Boolean(company?.meal_shifts_enabled)

  if (!bandeja) {
    return {
      companyName,
      mealShiftsEnabled,
      employees: [],
      extras: { total: 0, days: [] },
      total: 0,
      morningTotal: 0,
      afternoonTotal: 0,
    }
  }

  const [{ data: details }, { data: members }, { data: sectors }, { data: calendarDays }] = await Promise.all([
    supabase
      .from('v_selection_details')
      .select('employee_id, service_date, meal_shift, nombre, apellido, dni')
      .eq('company_id', companyId)
      .eq('status', 'SUBMITTED')
      .eq('category_id', bandeja.id)
      .gte('service_date', start)
      .lte('service_date', end),
    supabase
      .from('memberships')
      .select('user_id, sector_id, started_at, ended_at')
      .eq('company_id', companyId)
      .in('role', ['EMPLOYEE', 'COMPANY_ADMIN'])
      .lte('started_at', end)
      .or(`ended_at.is.null,ended_at.gte.${start}`),
    supabase
      .from('company_sectors')
      .select('id, name')
      .eq('company_id', companyId),
    supabase
      .from('calendar_days')
      .select('id, service_date')
      .eq('business_space_id', spaceId)
      .gte('service_date', start)
      .lte('service_date', end),
  ])

  const extraDays = await loadBandejaExtraDays(supabase, spaceId, companyId, bandeja.id, calendarDays ?? [])

  const sectorName = new Map((sectors ?? []).map((sector) => [sector.id, sector.name]))
  const sectorByUser = new Map<string, string>()
  for (const member of members ?? []) {
    if (sectorByUser.has(member.user_id)) continue
    sectorByUser.set(member.user_id, member.sector_id ? sectorName.get(member.sector_id) ?? 'Sin sector' : 'Sin sector')
  }

  const byEmployee = new Map<string, MonthlyTrayEmployee>()
  for (const row of details ?? []) {
    if (!row.employee_id || !row.service_date) continue
    const mealShift: MealShift | null =
      row.meal_shift === 'MORNING' || row.meal_shift === 'AFTERNOON' ? row.meal_shift : null
    const current = byEmployee.get(row.employee_id) ?? {
      id: row.employee_id,
      apellido: row.apellido ?? '',
      nombre: row.nombre ?? '',
      dni: row.dni ?? '',
      sector: sectorByUser.get(row.employee_id) ?? 'Sin sector',
      total: 0,
      morning: 0,
      afternoon: 0,
      days: [],
    }
    if (current.days.some((day) => day.serviceDate === row.service_date)) {
      byEmployee.set(row.employee_id, current)
      continue
    }
    current.days.push({ serviceDate: row.service_date, mealShift })
    current.total += 1
    if (mealShift === 'MORNING') current.morning += 1
    if (mealShift === 'AFTERNOON') current.afternoon += 1
    byEmployee.set(row.employee_id, current)
  }

  const employees = [...byEmployee.values()]
    .map((employee) => ({
      ...employee,
      days: [...employee.days].sort((a, b) => a.serviceDate.localeCompare(b.serviceDate)),
    }))
    .sort((a, b) => {
      const last = a.apellido.localeCompare(b.apellido, 'es')
      if (last !== 0) return last
      return a.nombre.localeCompare(b.nombre, 'es')
    })

  const employeeTotal = employees.reduce((sum, employee) => sum + employee.total, 0)
  const extrasTotal = extraDays.reduce((sum, day) => sum + trayQuantity(day), 0)

  return {
    companyName,
    mealShiftsEnabled,
    employees,
    extras: { total: extrasTotal, days: extraDays },
    total: employeeTotal + extrasTotal,
    morningTotal: employees.reduce((sum, employee) => sum + employee.morning, 0),
    afternoonTotal: employees.reduce((sum, employee) => sum + employee.afternoon, 0),
  }
}

/** Junta las bandejas extra de la empresa por día. Varias opciones del mismo día se suman. */
export function groupExtraTrayDays(
  calendarDays: { id: string; service_date: string }[],
  extras: { calendar_day_id: string; quantity: number }[],
): MonthlyTrayDay[] {
  const dateById = new Map(calendarDays.map((day) => [day.id, day.service_date]))
  const quantityByDate = new Map<string, number>()
  for (const row of extras) {
    const serviceDate = dateById.get(row.calendar_day_id)
    const quantity = Number(row.quantity)
    if (!serviceDate || !Number.isFinite(quantity) || quantity <= 0) continue
    quantityByDate.set(serviceDate, (quantityByDate.get(serviceDate) ?? 0) + quantity)
  }
  return [...quantityByDate.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([serviceDate, quantity]) => ({ serviceDate, mealShift: null, quantity }))
}

async function loadBandejaExtraDays(
  supabase: Client,
  spaceId: string,
  companyId: string,
  categoryId: string,
  calendarDays: { id: string; service_date: string }[],
) {
  if (calendarDays.length === 0) return []
  const { data } = await supabase
    .from('company_day_extras')
    .select('calendar_day_id, quantity')
    .eq('business_space_id', spaceId)
    .eq('company_id', companyId)
    .eq('category_id', categoryId)
    .in('calendar_day_id', calendarDays.map((day) => day.id))
  return groupExtraTrayDays(calendarDays, data ?? [])
}

export function monthlyTraysCsv(report: MonthlyTrayReport): string[][] {
  if (report.mealShiftsEnabled) {
    return [
      ['Empleado', 'DNI', 'Sector', 'Viandas', 'Mañana', 'Tarde', 'Fechas'],
      ...report.employees.map((employee) => [
        `${employee.apellido}, ${employee.nombre}`.replace(/^,\s*|\s*,\s*$/g, '').trim() || 'Sin nombre',
        employee.dni,
        employee.sector,
        String(employee.total),
        String(employee.morning),
        String(employee.afternoon),
        formatTrayDaysList(employee.days, true),
      ]),
      ...(report.extras.total > 0 ? [[
        'Bandejas extras',
        '',
        '',
        String(report.extras.total),
        '',
        '',
        formatTrayDaysList(report.extras.days, false),
      ]] : []),
      ['Total', '', '', String(report.total), String(report.morningTotal), String(report.afternoonTotal), ''],
    ]
  }
  return [
    ['Empleado', 'DNI', 'Sector', 'Viandas', 'Fechas'],
    ...report.employees.map((employee) => [
      `${employee.apellido}, ${employee.nombre}`.replace(/^,\s*|\s*,\s*$/g, '').trim() || 'Sin nombre',
      employee.dni,
      employee.sector,
      String(employee.total),
      formatTrayDaysList(employee.days, false),
    ]),
    ...(report.extras.total > 0 ? [[
      'Bandejas extras',
      '',
      '',
      String(report.extras.total),
      formatTrayDaysList(report.extras.days, false),
    ]] : []),
    ['Total', '', '', String(report.total), ''],
  ]
}
