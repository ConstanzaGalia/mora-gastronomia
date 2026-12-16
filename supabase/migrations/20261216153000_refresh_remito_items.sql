-- El remito deja de ser un snapshot eterno: cada apertura recalcula las líneas
-- con las elecciones SUBMITTED y los extras actuales. El folio se conserva.
-- Delimitadores $get_or_create_remito$ (no $$) para poder pegarlo en el SQL Editor.

drop function if exists private.replace_remito_items(uuid, uuid, date, boolean);

create or replace function public.get_or_create_remito(p_company_id uuid, p_service_date date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $get_or_create_remito$
declare
  v_space   uuid;
  v_remito  uuid;
  v_folio   bigint;
  v_shifts  boolean;
  v_try     integer;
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

  for v_try in 1..2 loop
    begin
      select r.id into v_remito
      from public.remitos r
      where r.company_id = p_company_id
        and r.service_date = p_service_date
      for update;

      if v_remito is null then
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
      end if;

      delete from public.remito_items
      where remito_id = v_remito;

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
        if v_try = 2 then
          raise;
        end if;
    end;
  end loop;

  raise exception using errcode = 'P0001', message = 'REMITO_CREATE_FAILED';
end;
$get_or_create_remito$;

comment on function public.get_or_create_remito(uuid, date) is
  'Busca o crea un remito y recalcula las líneas con las elecciones actuales. Conserva el folio. Si la empresa tiene turnos, agrupa por turno. El nombre de opción incluye · Celíaco.';

comment on table public.remitos is
  'Remito de entrega. Un comprobante por empresa y fecha; folio secuencial por espacio. Las líneas se actualizan al abrir.';

comment on table public.remito_items is
  'Líneas del remito recalculadas en cada apertura con las elecciones y extras actuales.';

revoke execute on function public.get_or_create_remito(uuid, date) from public, anon;
grant execute on function public.get_or_create_remito(uuid, date) to authenticated, service_role;
