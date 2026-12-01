-- Medio del gasto. Efectivo y tarjeta cuentan en el mes.
-- Cuenta corriente queda como deuda del proveedor hasta que se anota el pago.

create type public.expense_method as enum ('EFECTIVO', 'TARJETA', 'CUENTA_CORRIENTE');

alter table public.space_expenses
  add column method public.expense_method;

update public.space_expenses
  set method = 'CUENTA_CORRIENTE'
  where supplier_id is not null;

alter table public.space_expenses
  add constraint space_expenses_cuenta_corriente_supplier_check
  check (method is distinct from 'CUENTA_CORRIENTE' or supplier_id is not null);

comment on table public.space_expenses is
  'Gastos del espacio. Efectivo y tarjeta cuentan en el mes. Cuenta corriente es un cargo al proveedor.';
comment on column public.space_expenses.method is
  'Efectivo o tarjeta cuentan en el mes, aunque tengan proveedor. Cuenta corriente es deuda hasta el pago. Vacío = gasto suelto anterior, cuenta en el mes.';
comment on column public.space_expenses.supplier_id is
  'Proveedor de la factura. Con cuenta corriente suma deuda. Con efectivo o tarjeta solo sirve para filtrar.';

alter table public.event_expenses
  add column method public.expense_method;

alter table public.event_expenses
  add constraint event_expenses_method_check
  check (method is distinct from 'CUENTA_CORRIENTE');

comment on column public.event_expenses.method is
  'Medio del gasto del evento: efectivo o tarjeta. Vacío en gastos anteriores.';
