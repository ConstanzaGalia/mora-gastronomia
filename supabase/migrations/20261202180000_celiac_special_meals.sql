-- Viandas especiales para celíacos: flag en el plato y en la persona.
-- Quien es celíaco solo ve opciones is_celiac; el resto solo ve las comunes.

alter table public.profiles
  add column if not exists is_celiac boolean not null default false;

alter table public.gastronomic_options
  add column if not exists is_celiac boolean not null default false;

comment on column public.profiles.is_celiac is
  'Si es verdadero, la persona solo ve opciones especiales para celíacos.';
comment on column public.gastronomic_options.is_celiac is
  'Opción especial para celíacos. Quien no es celíaco no la ve en Mi menú.';

create or replace function private.trg_profiles_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  if new.id <> old.id then
    raise exception using errcode = 'P0001', message = 'IMMUTABLE_FIELDS';
  end if;
  if (new.dni is distinct from old.dni or new.activo is distinct from old.activo)
     and not private.can_admin_profile_identity(old.id) then
    raise exception using errcode = '42501', message = 'FORBIDDEN',
      detail = 'Solo un admin de Mora o del espacio puede cambiar DNI o estado.';
  end if;
  if (new.nombre is distinct from old.nombre or new.apellido is distinct from old.apellido)
     and not private.can_manage_profile(old.id) then
    raise exception using errcode = '42501', message = 'FORBIDDEN',
      detail = 'Nombre y apellido los modifica un administrador.';
  end if;
  if new.is_celiac is distinct from old.is_celiac
     and not private.can_manage_profile(old.id) then
    raise exception using errcode = '42501', message = 'FORBIDDEN',
      detail = 'La condición de celíaco la marca un administrador.';
  end if;
  return new;
end;
$$;

create or replace function private.trg_selection_items_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_selection_id uuid;
  v_status       public.selection_status;
  v_company_id   uuid;
  v_day_id       uuid;
  v_service_date date;
  v_employee_id  uuid;
  v_opt_active   boolean;
  v_cat_active   boolean;
  v_option_celiac boolean;
  v_person_celiac boolean;
begin
  if tg_op = 'DELETE' then
    v_selection_id := old.selection_id;
  else
    v_selection_id := new.selection_id;
  end if;

  select s.status, s.company_id, s.calendar_day_id, s.service_date, s.employee_id
    into v_status, v_company_id, v_day_id, v_service_date, v_employee_id
  from public.employee_selections s where s.id = v_selection_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'SELECTION_NOT_FOUND';
  end if;
  if v_status <> 'SUBMITTED' then
    raise exception using errcode = 'P0001', message = 'SELECTION_CANCELLED';
  end if;
  if not private.is_within_selection_window(v_service_date, v_company_id) then
    raise exception using errcode = 'P0001', message = 'SELECTION_LOCKED',
      detail = 'La elección ya está cerrada y no puede modificarse.';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if tg_op = 'UPDATE' and new.selection_id <> old.selection_id then
    raise exception using errcode = 'P0001', message = 'IMMUTABLE_FIELDS';
  end if;

  if not private.is_category_enabled_for_company(v_company_id, new.category_id) then
    raise exception using errcode = 'P0001', message = 'CATEGORY_NOT_ENABLED',
      detail = 'La categoría no está habilitada para la empresa.';
  end if;

  select o.active, c.active, o.is_celiac into v_opt_active, v_cat_active, v_option_celiac
  from public.gastronomic_options o
  join public.gastronomic_categories c on c.id = o.category_id
  where o.id = new.option_id and o.category_id = new.category_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'OPTION_CATEGORY_MISMATCH';
  end if;
  if not (v_opt_active and v_cat_active) then
    raise exception using errcode = 'P0001', message = 'OPTION_INACTIVE';
  end if;
  if not private.is_option_available(v_day_id, new.option_id) then
    raise exception using errcode = 'P0001', message = 'OPTION_NOT_AVAILABLE',
      detail = 'La opción no está disponible para ese día.';
  end if;

  select p.is_celiac into v_person_celiac from public.profiles p where p.id = v_employee_id;
  if coalesce(v_option_celiac, false) is distinct from coalesce(v_person_celiac, false) then
    raise exception using errcode = 'P0001', message = 'OPTION_DIET_MISMATCH',
      detail = 'Esa opción no corresponde a tu menú.';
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
  join public.companies co on co.id = m.company_id and co.active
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
  'Menú del día para el usuario autenticado. Filtra opciones comunes o especiales según profiles.is_celiac.';

create or replace view public.v_selection_details
with (security_invoker = true) as
select
  s.id                  as selection_id,
  s.business_space_id,
  s.service_date,
  s.company_id,
  co.nombre_comercial   as company_name,
  s.employee_id,
  p.dni,
  p.nombre,
  p.apellido,
  s.status,
  s.submitted_at,
  s.locked_at,
  (private.fn_now() >= s.locked_at) as is_locked,
  i.category_id,
  c.name                as category_name,
  c.sort_order          as category_sort_order,
  i.option_id,
  o.name                as option_name,
  s.meal_shift,
  o.is_celiac           as option_is_celiac
from public.employee_selections s
left join public.companies co                on co.id = s.company_id
left join public.profiles p                  on p.id = s.employee_id
left join public.employee_selection_items i  on i.selection_id = s.id
left join public.gastronomic_categories c    on c.id = i.category_id
left join public.gastronomic_options o       on o.id = i.option_id;
