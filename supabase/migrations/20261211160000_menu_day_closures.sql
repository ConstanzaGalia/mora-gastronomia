-- Días en los que una empresa, o todas, no eligen menú.
-- Mora lo carga desde el calendario. No apaga el día de servicio:
-- las demás empresas siguen viendo el menú.

create table public.menu_day_closures (
  id                 uuid primary key default gen_random_uuid(),
  business_space_id  uuid not null references public.business_spaces(id) on delete restrict,
  service_date       date not null,
  company_id         uuid,
  created_by         uuid references public.profiles(id) on delete set null,
  created_at         timestamptz not null default now(),
  constraint menu_day_closures_company_space_fkey
    foreign key (company_id, business_space_id)
    references public.companies(id, business_space_id) on delete restrict
);

comment on table public.menu_day_closures is
  'Día sin menú para una empresa. company_id nulo cierra el día para todas, también las que se den de alta después.';
comment on column public.menu_day_closures.company_id is
  'Nulo = todas las empresas del espacio. Si no, solo esa empresa.';

create unique index menu_day_closures_global_key
  on public.menu_day_closures (business_space_id, service_date)
  where company_id is null;

create unique index menu_day_closures_company_key
  on public.menu_day_closures (business_space_id, service_date, company_id)
  where company_id is not null;

create index menu_day_closures_company_idx
  on public.menu_day_closures (company_id)
  where company_id is not null;

alter table public.menu_day_closures enable row level security;

create policy menu_day_closures_select on public.menu_day_closures
  for select to authenticated
  using (private.has_space_access(business_space_id));

create policy menu_day_closures_insert on public.menu_day_closures
  for insert to authenticated
  with check (private.has_space_access(business_space_id));

create policy menu_day_closures_delete on public.menu_day_closures
  for delete to authenticated
  using (private.has_space_access(business_space_id));

grant select, insert, delete on public.menu_day_closures to authenticated, service_role;

create or replace function private.menu_day_closed(
  p_space uuid,
  p_date date,
  p_company uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.menu_day_closures c
    where c.business_space_id = p_space
      and c.service_date = p_date
      and (c.company_id is null or c.company_id = p_company)
  );
$$;

comment on function private.menu_day_closed(uuid, date, uuid) is
  'Verdadero si esa fecha está cerrada para la empresa o para todo el espacio.';

revoke all on function private.menu_day_closed(uuid, date, uuid) from public;

create or replace function public.menu_day_is_closed(
  p_service_date date,
  p_company_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_space uuid;
begin
  select c.business_space_id into v_space
  from public.companies c
  where c.id = p_company_id;

  if v_space is null then
    return false;
  end if;

  if not (
    private.has_space_access(v_space)
    or private.can_view_company(p_company_id)
  ) then
    raise exception using errcode = '42501', message = 'FORBIDDEN';
  end if;

  return private.menu_day_closed(v_space, p_service_date, p_company_id);
end;
$$;

comment on function public.menu_day_is_closed(date, uuid) is
  'Indica si el menú de esa empresa está cerrado ese día, sin listar los cierres.';

revoke execute on function public.menu_day_is_closed(date, uuid) from public, anon;
grant execute on function public.menu_day_is_closed(date, uuid) to authenticated, service_role;

create or replace function private.trg_employee_selections_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now            timestamptz := private.fn_now();
  v_service_date   date;
  v_space          uuid;
  v_is_service_day boolean;
  v_week_status    public.calendar_week_status;
  v_membership     uuid;
  v_shifts         boolean;
begin
  if tg_op = 'INSERT' then
    select d.service_date, d.business_space_id, d.is_service_day, w.status
      into v_service_date, v_space, v_is_service_day, v_week_status
    from public.calendar_days d
    join public.calendar_weeks w on w.id = d.calendar_week_id
    where d.id = new.calendar_day_id;

    if not found then
      raise exception using errcode = 'P0001', message = 'CALENDAR_DAY_NOT_FOUND';
    end if;
    if v_week_status <> 'PUBLISHED' then
      raise exception using errcode = 'P0001', message = 'WEEK_NOT_PUBLISHED';
    end if;
    if not v_is_service_day then
      raise exception using errcode = 'P0001', message = 'NOT_A_SERVICE_DAY';
    end if;

    new.service_date      := v_service_date;
    new.business_space_id := v_space;

    select c.meal_shifts_enabled into v_shifts
    from public.companies c
    where c.id = new.company_id and c.business_space_id = v_space and c.active;
    if not found then
      raise exception using errcode = 'P0001', message = 'COMPANY_NOT_AVAILABLE';
    end if;

    if private.menu_day_closed(v_space, v_service_date, new.company_id) then
      raise exception using errcode = 'P0001', message = 'MENU_DAY_CLOSED',
        detail = 'Ese día no hay menú para tu empresa.';
    end if;

    if coalesce(v_shifts, false) then
      if new.meal_shift is null then
        raise exception using errcode = 'P0001', message = 'MEAL_SHIFT_REQUIRED',
          detail = 'Elegí si vas a comer a la mañana o a la tarde.';
      end if;
    elsif new.meal_shift is not null then
      raise exception using errcode = 'P0001', message = 'MEAL_SHIFT_NOT_ALLOWED',
        detail = 'Esta empresa no separa turnos de comida.';
    end if;

    v_membership := private.employee_membership_on(new.employee_id, new.company_id, new.service_date);
    if v_membership is null then
      raise exception using errcode = 'P0001', message = 'NO_ACTIVE_MEMBERSHIP',
        detail = 'El empleado no pertenece a esa empresa en la fecha del servicio.';
    end if;
    new.membership_id := v_membership;

    new.locked_at := private.selection_deadline(new.service_date, new.company_id);
    if not private.is_within_selection_window(new.service_date, new.company_id) then
      raise exception using errcode = 'P0001', message = 'SELECTION_WINDOW_CLOSED',
        detail = 'El plazo para elegir ya cerró.';
    end if;

    new.status       := 'SUBMITTED';
    new.submitted_at := v_now;
    new.cancelled_at := null;
    return new;
  end if;

  if new.employee_id <> old.employee_id
     or new.company_id <> old.company_id
     or new.calendar_day_id <> old.calendar_day_id
     or new.service_date <> old.service_date
     or new.business_space_id <> old.business_space_id
     or new.membership_id <> old.membership_id
     or new.locked_at <> old.locked_at then
    raise exception using errcode = 'P0001', message = 'IMMUTABLE_FIELDS';
  end if;

  if old.status = 'CANCELLED' then
    raise exception using errcode = 'P0001', message = 'SELECTION_CANCELLED';
  end if;

  if new.status = 'CANCELLED' then
    if not (
      private.is_within_selection_window(old.service_date, old.company_id)
      or private.company_admin_can_cancel(old.service_date, old.company_id)
      or private.has_space_access(old.business_space_id)
      or exists (
           select 1 from public.memberships m
           where m.id = old.membership_id
             and m.ended_at is not null
             and m.ended_at < old.service_date)
    ) then
      raise exception using errcode = 'P0001', message = 'SELECTION_LOCKED',
        detail = 'La elección ya está cerrada y no puede modificarse.';
    end if;
    new.cancelled_at := v_now;
    return new;
  end if;

  if private.menu_day_closed(old.business_space_id, old.service_date, old.company_id) then
    raise exception using errcode = 'P0001', message = 'MENU_DAY_CLOSED',
      detail = 'Ese día no hay menú para tu empresa.';
  end if;

  select c.meal_shifts_enabled into v_shifts
  from public.companies c
  where c.id = new.company_id;
  if coalesce(v_shifts, false) then
    if new.meal_shift is null then
      raise exception using errcode = 'P0001', message = 'MEAL_SHIFT_REQUIRED',
        detail = 'Elegí si vas a comer a la mañana o a la tarde.';
    end if;
  elsif new.meal_shift is not null then
    raise exception using errcode = 'P0001', message = 'MEAL_SHIFT_NOT_ALLOWED',
      detail = 'Esta empresa no separa turnos de comida.';
  end if;

  if not private.is_within_selection_window(old.service_date, old.company_id) then
    raise exception using errcode = 'P0001', message = 'SELECTION_LOCKED',
      detail = 'La elección ya está cerrada y no puede modificarse.';
  end if;
  new.submitted_at := v_now;
  return new;
end;
$$;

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
  return new;
end;
$$;

drop function if exists public.get_my_menu(date, uuid);
create or replace function public.get_my_menu(p_service_date date, p_company_id uuid default null)
returns table (
  calendar_day_id uuid, service_date date, company_id uuid, company_name text,
  category_id uuid, category_name text, category_sort_order integer,
  option_id uuid, option_name text, option_sort_order integer,
  deadline timestamptz, window_open boolean, is_selected boolean,
  meal_shifts_enabled boolean, selected_meal_shift public.meal_shift)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.service_date, co.id, co.nombre_comercial,
         c.id, c.name, c.sort_order,
         o.id, o.name, o.sort_order,
         private.selection_deadline(d.service_date, co.id),
         private.is_within_selection_window(d.service_date, co.id),
         exists (select 1
                 from public.employee_selections s
                 join public.employee_selection_items i on i.selection_id = s.id
                 where s.employee_id = (select auth.uid())
                   and s.calendar_day_id = d.id
                   and s.company_id = co.id
                   and s.status = 'SUBMITTED'
                   and i.option_id = o.id),
         co.meal_shifts_enabled,
         (select s.meal_shift
          from public.employee_selections s
          where s.employee_id = (select auth.uid())
            and s.calendar_day_id = d.id
            and s.company_id = co.id
            and s.status = 'SUBMITTED'
          limit 1)
  from (
    select distinct on (m.company_id)
           m.user_id, m.company_id, m.business_space_id, m.status, m.started_at, m.ended_at
    from public.memberships m
    where m.user_id = (select auth.uid())
      and m.role in ('EMPLOYEE', 'COMPANY_ADMIN')
      and (p_company_id is null or m.company_id = p_company_id)
      and private.is_current_membership(m.status, m.started_at, m.ended_at, p_service_date)
    order by m.company_id, case m.role when 'EMPLOYEE' then 0 else 1 end
  ) m
  join public.profiles p on p.id = m.user_id and p.activo
  join public.companies co
    on co.id = m.company_id
   and co.active
   and not private.menu_day_closed(co.business_space_id, p_service_date, co.id)
  join public.calendar_days d
    on d.business_space_id = m.business_space_id
   and d.service_date = p_service_date
   and d.is_service_day
  join public.calendar_weeks w on w.id = d.calendar_week_id and w.status = 'PUBLISHED'
  join public.daily_availability a on a.calendar_day_id = d.id
  join public.gastronomic_categories c on c.id = a.category_id and c.active
  join public.company_gastronomic_categories cgc
    on cgc.company_id = co.id and cgc.category_id = c.id and cgc.active
  join public.gastronomic_options o on o.id = a.option_id and o.active and o.is_celiac = p.is_celiac
  order by co.nombre_comercial, c.sort_order, c.name, a.sort_order, o.sort_order, o.name;
$$;

revoke execute on function public.get_my_menu(date, uuid) from public, anon;
grant execute on function public.get_my_menu(date, uuid) to authenticated;

comment on function public.get_my_menu(date, uuid) is
  'Menú del día para el usuario autenticado. Omite empresas con el día cerrado y filtra por profiles.is_celiac.';

create or replace function public.save_menu_day_closures(
  p_week_id uuid,
  p_closures jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space     uuid;
  v_dates     date[];
  v_wanted    jsonb := '[]'::jsonb;
  v_kept      jsonb;
  v_item      jsonb;
  v_date      date;
  v_company   uuid;
  v_cancelled integer := 0;
  v_batch     integer;
begin
  if p_closures is null or jsonb_typeof(p_closures) <> 'array' then
    raise exception using errcode = 'P0001', message = 'INVALID_CLOSURES',
      detail = 'El cierre del día no tiene un formato válido.';
  end if;

  select w.business_space_id into v_space
  from public.calendar_weeks w
  where w.id = p_week_id;

  if v_space is null or not private.has_space_access(v_space) then
    raise exception using errcode = '42501', message = 'FORBIDDEN';
  end if;

  select coalesce(array_agg(d.service_date), array[]::date[])
    into v_dates
  from public.calendar_days d
  where d.calendar_week_id = p_week_id
    and d.business_space_id = v_space;

  for v_item in select value from jsonb_array_elements(p_closures)
  loop
    begin
      v_date := (v_item ->> 'service_date')::date;
    exception
      when others then
        raise exception using errcode = 'P0001', message = 'DATE_OUTSIDE_WEEK',
          detail = 'La fecha queda fuera de la semana.';
    end;

    if v_date is null or not v_date = any (v_dates) then
      raise exception using errcode = 'P0001', message = 'DATE_OUTSIDE_WEEK',
        detail = 'La fecha queda fuera de la semana.';
    end if;

    if nullif(v_item ->> 'company_id', '') is null then
      v_company := null;
    else
      begin
        v_company := (v_item ->> 'company_id')::uuid;
      exception
        when others then
          raise exception using errcode = 'P0001', message = 'COMPANY_NOT_AVAILABLE',
            detail = 'La empresa no está disponible en ese espacio.';
      end;
      if not exists (
        select 1
        from public.companies c
        where c.id = v_company
          and c.business_space_id = v_space
          and c.active
      ) then
        raise exception using errcode = 'P0001', message = 'COMPANY_NOT_AVAILABLE',
          detail = 'La empresa no está disponible en ese espacio.';
      end if;
    end if;

    if not exists (
      select 1
      from jsonb_array_elements(v_wanted) e
      where (e ->> 'service_date')::date = v_date
        and (e ->> 'company_id') is not distinct from v_company::text
    ) then
      v_wanted := v_wanted || jsonb_build_array(
        jsonb_build_object('service_date', v_date, 'company_id', v_company)
      );
    end if;
  end loop;

  select coalesce(jsonb_agg(e), '[]'::jsonb)
    into v_kept
  from jsonb_array_elements(v_wanted) e
  where (e ->> 'company_id') is null
     or not exists (
       select 1
       from jsonb_array_elements(v_wanted) g
       where (g ->> 'service_date') = (e ->> 'service_date')
         and (g ->> 'company_id') is null
     );
  v_wanted := v_kept;

  delete from public.menu_day_closures c
  where c.business_space_id = v_space
    and c.service_date = any (v_dates)
    and not exists (
      select 1
      from jsonb_array_elements(v_wanted) e
      where (e ->> 'service_date')::date = c.service_date
        and c.company_id is not distinct from nullif(e ->> 'company_id', '')::uuid
    );

  insert into public.menu_day_closures (business_space_id, service_date, company_id, created_by)
  select v_space,
         (e ->> 'service_date')::date,
         nullif(e ->> 'company_id', '')::uuid,
         (select auth.uid())
  from jsonb_array_elements(v_wanted) e
  where not exists (
    select 1
    from public.menu_day_closures c
    where c.business_space_id = v_space
      and c.service_date = (e ->> 'service_date')::date
      and c.company_id is not distinct from nullif(e ->> 'company_id', '')::uuid
  );

  for v_item in select value from jsonb_array_elements(v_wanted)
  loop
    v_date := (v_item ->> 'service_date')::date;
    v_company := nullif(v_item ->> 'company_id', '')::uuid;

    update public.employee_selections
       set status = 'CANCELLED'
     where status = 'SUBMITTED'
       and business_space_id = v_space
       and service_date = v_date
       and (v_company is null or company_id = v_company);
    get diagnostics v_batch = row_count;
    v_cancelled := v_cancelled + v_batch;

    delete from public.company_day_extras e
    using public.calendar_days d
    where e.calendar_day_id = d.id
      and e.business_space_id = v_space
      and d.business_space_id = v_space
      and d.service_date = v_date
      and (v_company is null or e.company_id = v_company);
  end loop;

  return v_cancelled;
end;
$$;

comment on function public.save_menu_day_closures(uuid, jsonb) is
  'Reemplaza los cierres de la semana, anula las elecciones afectadas y borra sus extras. Devuelve cuántas elecciones anuló.';

revoke execute on function public.save_menu_day_closures(uuid, jsonb) from public, anon;
grant execute on function public.save_menu_day_closures(uuid, jsonb) to authenticated, service_role;
