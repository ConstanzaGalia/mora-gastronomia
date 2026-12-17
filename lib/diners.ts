import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import type { MealShift } from '@/lib/format'
import { celiacOptionName } from '@/lib/menu'

export type DinerCategory = { id: string; name: string }

export type Diner = {
  id: string
  apellido: string
  nombre: string
  dni: string
  sectorId: string | null
  selectionId: string | null
  mealShift: MealShift | null
  membershipActive: boolean
  choices: Record<string, string>
}

export type DinerGroup = {
  id: string
  name: string
  diners: Diner[]
}

export type DinerPeopleFilter = 'pidieron' | 'todas'

export type DinerSortKey =
  | { type: 'apellido' }
  | { type: 'sector' }
  | { type: 'turno' }
  | { type: 'category'; categoryId: string }

export type DinerReport = {
  categories: DinerCategory[]
  diners: Diner[]
  groups: DinerGroup[] | null
  mealShiftsEnabled: boolean
}

export type DinerExtra = {
  category_id: string
  option_name: string
  quantity: number
  category_sort_order: number
  meal_shift?: MealShift | null
}

export function dinerExtraChoices(extras: DinerExtra[], categoryIds: readonly string[]): Record<string, string> {
  const offered = new Set(categoryIds)
  const choices: Record<string, string> = {}
  const sorted = extras
    .filter((row) => row.quantity > 0 && offered.has(row.category_id))
    .sort((a, b) =>
      a.category_sort_order - b.category_sort_order
      || mealShiftRank(a.meal_shift ?? null) - mealShiftRank(b.meal_shift ?? null)
      || a.option_name.localeCompare(b.option_name, 'es'),
    )
  for (const extra of sorted) {
    const label = `${extra.quantity}× ${extra.option_name}`
    choices[extra.category_id] = choices[extra.category_id] ? `${choices[extra.category_id]}, ${label}` : label
  }
  return choices
}

export function hasDinerExtras(extras: DinerExtra[] | undefined): extras is DinerExtra[] {
  return Boolean(extras?.some((row) => row.quantity > 0))
}

type Client = SupabaseClient<Database>

export function dinerLabel(diner: { apellido: string; nombre: string }) {
  return `${diner.apellido}, ${diner.nombre}`.replace(/^,\s*|\s*,\s*$/g, '').trim() || 'Sin nombre'
}

export function compareDiners(a: { apellido: string; nombre: string }, b: { apellido: string; nombre: string }) {
  const last = a.apellido.localeCompare(b.apellido, 'es')
  if (last !== 0) return last
  return a.nombre.localeCompare(b.nombre, 'es')
}

export function dinerPeopleFilter(value: string | undefined): DinerPeopleFilter {
  return value === 'todas' ? 'todas' : 'pidieron'
}

export function parseDinerSortKey(
  value: string | undefined,
  options: {
    hasSectors: boolean
    mealShiftsEnabled: boolean
    categoryIds: readonly string[]
  },
): DinerSortKey {
  if (value === 'sector' && options.hasSectors) return { type: 'sector' }
  if (value === 'turno' && options.mealShiftsEnabled) return { type: 'turno' }
  if (value?.startsWith('cat:')) {
    const categoryId = value.slice(4)
    if (categoryId && options.categoryIds.includes(categoryId)) {
      return { type: 'category', categoryId }
    }
  }
  return { type: 'apellido' }
}

export function dinerSortValue(key: DinerSortKey): string {
  return key.type === 'category' ? `cat:${key.categoryId}` : key.type
}

export function dinerSortGroupsTable(key: DinerSortKey): boolean {
  return key.type === 'apellido' || key.type === 'sector'
}

function mealShiftRank(shift: MealShift | null): number {
  if (shift === 'MORNING') return 0
  if (shift === 'AFTERNOON') return 1
  return 2
}

function compareChoice(a: string, b: string): number {
  const aEmpty = a.length === 0
  const bEmpty = b.length === 0
  if (aEmpty !== bEmpty) return aEmpty ? 1 : -1
  return a.localeCompare(b, 'es')
}

export function sortDiners(diners: Diner[], key: DinerSortKey, sectorOrder?: ReadonlyMap<string, number>): Diner[] {
  const list = [...diners]
  if (key.type === 'turno') {
    return list.sort((a, b) => {
      const rank = mealShiftRank(a.mealShift) - mealShiftRank(b.mealShift)
      return rank !== 0 ? rank : compareDiners(a, b)
    })
  }
  if (key.type === 'category') {
    const categoryId = key.categoryId
    return list.sort((a, b) => {
      const choice = compareChoice(a.choices[categoryId] ?? '', b.choices[categoryId] ?? '')
      return choice !== 0 ? choice : compareDiners(a, b)
    })
  }
  if (key.type === 'sector') {
    const fallback = (sectorOrder?.size ?? 0) + 1
    return list.sort((a, b) => {
      const aRank = a.sectorId && sectorOrder?.has(a.sectorId) ? sectorOrder.get(a.sectorId)! : fallback
      const bRank = b.sectorId && sectorOrder?.has(b.sectorId) ? sectorOrder.get(b.sectorId)! : fallback
      if (aRank !== bRank) return aRank - bRank
      return compareDiners(a, b)
    })
  }
  return list.sort(compareDiners)
}

export function dinersInPrintOrder(report: DinerReport, key: DinerSortKey): Diner[] {
  if (key.type === 'sector' && report.groups && report.groups.length > 0) {
    return report.groups.flatMap((group) => group.diners)
  }
  return sortDiners(report.diners, key)
}

export function dinerSortDescription(key: DinerSortKey, categories: DinerCategory[]): string | null {
  if (key.type === 'apellido') return null
  if (key.type === 'sector') return 'Las etiquetas se descargan por sector.'
  if (key.type === 'turno') return 'Las etiquetas se descargan por turno.'
  const name = categories.find((category) => category.id === key.categoryId)?.name
  return name ? `Las etiquetas se descargan por ${name}.` : 'Las etiquetas se descargan en el orden elegido.'
}

export async function loadDiners(
  supabase: Client,
  companyId: string,
  date: string,
  personas: DinerPeopleFilter = 'pidieron',
  mealShiftFilter?: MealShift | null,
  sectorFilter?: string | null,
): Promise<DinerReport> {
  const [{ data: members }, { data: details }, { data: links }, { data: sectorRows }, { data: companyRow }] = await Promise.all([
    supabase
      .from('memberships')
      .select('user_id, role, sector_id, profiles!memberships_user_id_fkey(nombre, apellido, dni)')
      .eq('company_id', companyId)
      .in('role', ['EMPLOYEE', 'COMPANY_ADMIN'])
      .eq('status', 'ACTIVE')
      .lte('started_at', date)
      .or(`ended_at.is.null,ended_at.gte.${date}`),
    supabase
      .from('v_selection_details')
      .select('selection_id, employee_id, category_id, option_name, option_is_celiac, meal_shift')
      .eq('service_date', date)
      .eq('company_id', companyId)
      .eq('status', 'SUBMITTED'),
    supabase
      .from('company_gastronomic_categories')
      .select('category_id')
      .eq('company_id', companyId)
      .eq('active', true),
    supabase
      .from('company_sectors')
      .select('id, name, sort_order')
      .eq('company_id', companyId)
      .order('sort_order'),
    supabase.from('companies').select('meal_shifts_enabled').eq('id', companyId).maybeSingle(),
  ])
  const mealShiftsEnabled = Boolean(companyRow?.meal_shifts_enabled)

  const categoryIds = [...new Set((links ?? []).map((link) => link.category_id))]
  const { data: categoryRows } = categoryIds.length === 0
    ? { data: [] }
    : await supabase.from('gastronomic_categories').select('id, name, sort_order').in('id', categoryIds)
  const categories = (categoryRows ?? [])
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'es'))
    .map((category) => ({ id: category.id, name: category.name }))
  const offered = new Set(categories.map((category) => category.id))

  const choicesByEmployee = new Map<string, Record<string, string>>()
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
    if (!row.category_id || !row.option_name || !offered.has(row.category_id)) continue
    const choices = choicesByEmployee.get(row.employee_id) ?? {}
    const labeled = celiacOptionName(row.option_name, Boolean(row.option_is_celiac))
    choices[row.category_id] = choices[row.category_id] ? `${choices[row.category_id]}, ${labeled}` : labeled
    choicesByEmployee.set(row.employee_id, choices)
  }

  const people = new Map<string, Diner>()
  const ordered = [...(members ?? [])].sort((a, b) => Number(a.role !== 'EMPLOYEE') - Number(b.role !== 'EMPLOYEE'))
  for (const member of ordered) {
    if (people.has(member.user_id)) continue
    const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles
    people.set(member.user_id, {
      id: member.user_id,
      apellido: profile?.apellido ?? '',
      nombre: profile?.nombre ?? '',
      dni: profile?.dni ?? '',
      sectorId: member.sector_id,
      selectionId: selectionByEmployee.get(member.user_id) ?? null,
      mealShift: shiftByEmployee.get(member.user_id) ?? null,
      membershipActive: true,
      choices: choicesByEmployee.get(member.user_id) ?? {},
    })
  }

  // Pedidos de quienes ya no tienen membership activa (p. ej. baja el día anterior).
  const orphanIds = [...selectionByEmployee.keys()].filter((id) => !people.has(id))
  if (orphanIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, nombre, apellido, dni')
      .in('id', orphanIds)
    for (const profile of profiles ?? []) {
      people.set(profile.id, {
        id: profile.id,
        apellido: profile.apellido ?? '',
        nombre: profile.nombre ?? '',
        dni: profile.dni ?? '',
        sectorId: null,
        selectionId: selectionByEmployee.get(profile.id) ?? null,
        mealShift: shiftByEmployee.get(profile.id) ?? null,
        membershipActive: false,
        choices: choicesByEmployee.get(profile.id) ?? {},
      })
    }
  }

  let listed = personas === 'pidieron'
    ? [...people.values()].filter((diner) => Object.keys(diner.choices).length > 0 || diner.selectionId)
    : [...people.values()]
  
  // Aplicar filtro de turno
  if (mealShiftFilter) {
    listed = listed.filter((diner) => diner.mealShift === mealShiftFilter)
  }
  
  // Aplicar filtro de sector
  if (sectorFilter && sectorFilter !== 'todos') {
    if (sectorFilter === 'sin-sector') {
      listed = listed.filter((diner) => !diner.sectorId)
    } else {
      listed = listed.filter((diner) => diner.sectorId === sectorFilter)
    }
  }
  
  const diners = listed.sort(compareDiners)
  const sectors = sectorRows ?? []
  return { categories, diners, groups: groupDiners(diners, sectors), mealShiftsEnabled }
}

function groupDiners(diners: Diner[], sectors: { id: string; name: string }[]): DinerGroup[] | null {
  if (sectors.length === 0) return null
  const known = new Set(sectors.map((sector) => sector.id))
  const groups = sectors.map((sector) => ({
    id: sector.id,
    name: sector.name,
    diners: diners.filter((diner) => diner.sectorId === sector.id),
  }))
  const unassigned = diners.filter((diner) => !diner.sectorId || !known.has(diner.sectorId))
  if (unassigned.length) groups.push({ id: 'sin-sector', name: 'Sin sector', diners: unassigned })
  return groups.filter((group) => group.diners.length > 0)
}
