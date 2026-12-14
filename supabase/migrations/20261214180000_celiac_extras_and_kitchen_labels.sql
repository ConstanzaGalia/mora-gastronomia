-- Celíacos: no se cargan como extra; los listados de cocina y remito muestran « · Celíaco».

create or replace function private.trg_company_day_extras_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_id   uuid;
  v_day_id       uuid;
  v_space        uuid;
  v_service_date date;
  v_service      boolean;
  v_published    boolean;
  v_option_celiac boolean;
begin
  if tg_op = 'DELETE' then
    v_company_id := old.company_id;
    v_day_id := old.calendar_day_id;
    v_space := old.business_space_id;
  else
    v_company_id := new.company_id;
    v_day_id := new.calendar_day_id;
    v_space := new.business_space_id;
  end if;

  select d.service_date, d.is_service_day, w.status = 'PUBLISHED'
    into v_service_date, v_service, v_published
  from public.calendar_days d
  join public.calendar_weeks w on w.id = d.calendar_week_id
  where d.id = v_day_id and d.business_space_id = v_space;

  if not found or not v_service or not v_published then
    raise exception using errcode = 'P0001', message = 'CALENDAR_DAY_NOT_FOUND';
  end if;
  if not private.is_within_selection_window(v_service_date, v_company_id)
     and not private.has_space_access(v_space) then
    raise exception using errcode = 'P0001', message = 'SELECTION_WINDOW_CLOSED',
      detail = 'El plazo para cargar extras ya cerró.';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if private.menu_day_closed(v_space, v_service_date, v_company_id) then
    raise exception using errcode = 'P0001', message = 'MENU_DAY_CLOSED',
      detail = 'Ese día no hay menú para tu empresa.';
  end if;

  if not private.is_category_enabled_for_company(v_company_id, new.category_id) then
    raise exception using errcode = 'P0001', message = 'CATEGORY_NOT_ENABLED',
      detail = 'La categoría no está habilitada para la empresa.';
  end if;
  if not private.is_option_available(v_day_id, new.option_id) then
    raise exception using errcode = 'P0001', message = 'OPTION_NOT_AVAILABLE',
      detail = 'La opción no está disponible para ese día.';
  end if;

  select o.is_celiac into v_option_celiac
  from public.gastronomic_options o
  where o.id = new.option_id;
  if coalesce(v_option_celiac, false) then
    raise exception using errcode = 'P0001', message = 'EXTRA_CELIAC_NOT_ALLOWED',
      detail = 'Las opciones para celíacos no se cargan como extra. Van en la elección de esa persona.';
  end if;
  return new;
end;
$$;

create or replace function public.save_company_extras(p_calendar_day_id uuid, p_items jsonb, p_company_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company uuid;
  v_space   uuid;
  v_date    date;
  v_service boolean;
  v_space_admin boolean := false;
begin
  if p_company_id is not null then
    select c.id, c.business_space_id into v_company, v_space
    from public.companies c
    where c.id = p_company_id;
    if v_company is null or not private.has_space_access(v_space) then
      raise exception using errcode = '42501', message = 'FORBIDDEN';
    end if;
    v_space_admin := true;
  else
    select m.company_id, m.business_space_id into v_company, v_space
    from public.memberships m
    where m.user_id = (select auth.uid())
      and m.role = 'COMPANY_ADMIN'
      and private.is_current_membership(m.status, m.started_at, m.ended_at, private.fn_today())
    limit 1;
    if v_company is null then
      raise exception using errcode = '42501', message = 'FORBIDDEN';
    end if;
  end if;

  select d.service_date, d.is_service_day into v_date, v_service
  from public.calendar_days d
  where d.id = p_calendar_day_id and d.business_space_id = v_space;
  if v_date is null or not v_service then
    raise exception using errcode = 'P0001', message = 'CALENDAR_DAY_NOT_FOUND';
  end if;
  if not v_space_admin and not private.is_within_selection_window(v_date, v_company) then
    raise exception using errcode = 'P0001', message = 'SELECTION_WINDOW_CLOSED',
      detail = 'El plazo para cargar extras ya cerró.';
  end if;

  delete from public.company_day_extras e
  where e.calendar_day_id = p_calendar_day_id
    and e.company_id = v_company
    and not exists (
      select 1
      from public.gastronomic_options o
      where o.id = e.option_id
        and o.is_celiac
    );

  insert into public.company_day_extras (
    calendar_day_id, company_id, business_space_id, category_id, option_id, quantity
  )
  select p_calendar_day_id, v_company, v_space,
         (e ->> 'category_id')::uuid,
         (e ->> 'option_id')::uuid,
         (e ->> 'quantity')::integer
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
  where coalesce((e ->> 'quantity')::integer, 0) > 0;
end;
$$;

create or replace view public.v_daily_option_totals
with (security_invoker = true) as
select
  s.business_space_id,
  s.service_date,
  i.category_id,
  c.name        as category_name,
  c.sort_order  as category_sort_order,
  i.option_id,
  case when o.is_celiac then o.name || ' · Celíaco' else o.name end as option_name,
  count(*)::integer as total
from public.employee_selections s
join public.employee_selection_items i on i.selection_id = s.id
join public.gastronomic_categories c   on c.id = i.category_id
join public.gastronomic_options o      on o.id = i.option_id
where s.status = 'SUBMITTED'
group by s.business_space_id, s.service_date, i.category_id, c.name, c.sort_order,
         i.option_id, o.name, o.is_celiac;

create or replace view public.v_daily_company_option_totals
with (security_invoker = true) as
select
  s.business_space_id,
  s.service_date,
  s.company_id,
  co.nombre_comercial as company_name,
  i.category_id,
  c.name              as category_name,
  c.sort_order        as category_sort_order,
  i.option_id,
  case when o.is_celiac then o.name || ' · Celíaco' else o.name end as option_name,
  count(*)::integer   as total
from public.employee_selections s
join public.companies co               on co.id = s.company_id
join public.employee_selection_items i on i.selection_id = s.id
join public.gastronomic_categories c   on c.id = i.category_id
join public.gastronomic_options o      on o.id = i.option_id
where s.status = 'SUBMITTED'
group by s.business_space_id, s.service_date, s.company_id, co.nombre_comercial,
         i.category_id, c.name, c.sort_order, i.option_id, o.name, o.is_celiac;

create or replace view public.v_daily_company_shift_option_totals
with (security_invoker = true) as
select
  s.business_space_id,
  s.service_date,
  s.company_id,
  co.nombre_comercial as company_name,
  s.meal_shift,
  i.category_id,
  c.name              as category_name,
  c.sort_order        as category_sort_order,
  i.option_id,
  case when o.is_celiac then o.name || ' · Celíaco' else o.name end as option_name,
  count(*)::integer   as total
from public.employee_selections s
join public.companies co               on co.id = s.company_id
join public.employee_selection_items i on i.selection_id = s.id
join public.gastronomic_categories c   on c.id = i.category_id
join public.gastronomic_options o      on o.id = i.option_id
where s.status = 'SUBMITTED'
group by s.business_space_id, s.service_date, s.company_id, co.nombre_comercial, s.meal_shift,
         i.category_id, c.name, c.sort_order, i.option_id, o.name, o.is_celiac;

create or replace function public.get_or_create_remito(p_company_id uuid, p_service_date date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space   uuid;
  v_remito  uuid;
  v_folio   bigint;
  v_shifts  boolean;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'NOT_AUTHENTICATED';
  end if;

  select c.business_space_id, c.meal_shifts_enabled into v_space, v_shifts
  from public.companies c
  where c.id = p_company_id and c.active;
  if v_space is null then
    raise exception using errcode = 'P0001', message = 'COMPANY_NOT_AVAILABLE';
  end if;

  if not (
    private.has_space_access(v_space)
    or private.is_company_admin(p_company_id)
    or (private.scoped_can_view_company(p_company_id) and private.scoped_has_view('reportes'))
  ) then
    raise exception using errcode = '42501', message = 'FORBIDDEN';
  end if;

  select r.id into v_remito
  from public.remitos r
  where r.company_id = p_company_id
    and r.service_date = p_service_date;
  if v_remito is not null then
    return v_remito;
  end if;

  select coalesce(max(r.folio), 0) + 1 into v_folio
  from public.remitos r
  where r.business_space_id = v_space
    and r.point_of_sale = '0001';

  insert into public.remitos (
    business_space_id, company_id, service_date, point_of_sale, folio, created_by
  ) values (
    v_space, p_company_id, p_service_date, '0001', v_folio, auth.uid()
  )
  returning id into v_remito;

  if coalesce(v_shifts, false) then
    insert into public.remito_items (remito_id, category_name, option_name, quantity, sort_order, meal_shift)
    select
      v_remito,
      m.category_name,
      m.option_name,
      m.quantity,
      m.sort_order,
      m.meal_shift
    from (
      select
        x.category_name,
        x.option_name,
        x.meal_shift,
        sum(x.qty)::integer as quantity,
        min(x.sort_order)::integer as sort_order
      from (
        select
          c.name as category_name,
          case when o.is_celiac then o.name || ' · Celíaco' else o.name end as option_name,
          s.meal_shift,
          count(*)::integer as qty,
          c.sort_order
        from public.employee_selections s
        join public.employee_selection_items i on i.selection_id = s.id
        join public.gastronomic_categories c on c.id = i.category_id
        join public.gastronomic_options o on o.id = i.option_id
        where s.company_id = p_company_id
          and s.service_date = p_service_date
          and s.status = 'SUBMITTED'
        group by c.name, o.name, o.is_celiac, s.meal_shift, c.sort_order
        union all
        select
          c.name,
          case when o.is_celiac then o.name || ' · Celíaco' else o.name end,
          null::public.meal_shift,
          e.quantity,
          c.sort_order
        from public.company_day_extras e
        join public.calendar_days d on d.id = e.calendar_day_id
        join public.gastronomic_categories c on c.id = e.category_id
        join public.gastronomic_options o on o.id = e.option_id
        where e.company_id = p_company_id
          and d.service_date = p_service_date
      ) x
      group by x.category_name, x.option_name, x.meal_shift
    ) m
    where m.quantity > 0
    order by
      case m.meal_shift
        when 'MORNING' then 1
        when 'AFTERNOON' then 2
        else 3
      end,
      m.sort_order,
      m.category_name,
      m.option_name;
  else
    insert into public.remito_items (remito_id, category_name, option_name, quantity, sort_order, meal_shift)
    select
      v_remito,
      m.category_name,
      m.option_name,
      m.quantity,
      m.sort_order,
      null
    from (
      select
        x.category_name,
        x.option_name,
        sum(x.qty)::integer as quantity,
        min(x.sort_order)::integer as sort_order
      from (
        select
          c.name as category_name,
          case when o.is_celiac then o.name || ' · Celíaco' else o.name end as option_name,
          count(*)::integer as qty,
          c.sort_order
        from public.employee_selections s
        join public.employee_selection_items i on i.selection_id = s.id
        join public.gastronomic_categories c on c.id = i.category_id
        join public.gastronomic_options o on o.id = i.option_id
        where s.company_id = p_company_id
          and s.service_date = p_service_date
          and s.status = 'SUBMITTED'
        group by c.name, o.name, o.is_celiac, c.sort_order
        union all
        select
          c.name,
          case when o.is_celiac then o.name || ' · Celíaco' else o.name end,
          e.quantity,
          c.sort_order
        from public.company_day_extras e
        join public.calendar_days d on d.id = e.calendar_day_id
        join public.gastronomic_categories c on c.id = e.category_id
        join public.gastronomic_options o on o.id = e.option_id
        where e.company_id = p_company_id
          and d.service_date = p_service_date
      ) x
      group by x.category_name, x.option_name
    ) m
    where m.quantity > 0
    order by m.sort_order, m.category_name, m.option_name;
  end if;

  return v_remito;
exception
  when unique_violation then
    select r.id into v_remito
    from public.remitos r
    where r.company_id = p_company_id
      and r.service_date = p_service_date;
    if v_remito is null then
      raise;
    end if;
    return v_remito;
end;
$$;

comment on view public.v_daily_option_totals is
  'Totales por opción del día. El nombre incluye · Celíaco cuando gastronomic_options.is_celiac.';
comment on view public.v_daily_company_option_totals is
  'Totales por empresa y opción. El nombre incluye · Celíaco cuando gastronomic_options.is_celiac.';
comment on view public.v_daily_company_shift_option_totals is
  'Totales por opción y turno. El nombre incluye · Celíaco cuando gastronomic_options.is_celiac.';
comment on function public.save_company_extras(uuid, jsonb, uuid) is
  'Guarda extras del día. No acepta opciones celíacas y no borra extras celíacos ya cargados.';
comment on function public.get_or_create_remito(uuid, date) is
  'Busca o crea un remito. Si la empresa tiene turnos, agrupa los items por turno. El nombre de opción incluye · Celíaco.';

grant select on public.v_daily_option_totals to authenticated, service_role;
grant select on public.v_daily_company_option_totals to authenticated, service_role;
grant select on public.v_daily_company_shift_option_totals to authenticated, service_role;
grant execute on function public.save_company_extras(uuid, jsonb, uuid) to authenticated, service_role;
grant execute on function public.get_or_create_remito(uuid, date) to authenticated, service_role;
