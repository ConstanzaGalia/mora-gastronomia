-- Transferencia como medio de gasto, junto a efectivo y tarjeta.

alter type public.expense_method add value if not exists 'TRANSFERENCIA' after 'EFECTIVO';

comment on table public.space_expenses is
  'Gastos del espacio. Efectivo, transferencia y tarjeta cuentan en el mes. Cuenta corriente es un cargo al proveedor.';
comment on column public.space_expenses.method is
  'Efectivo, transferencia o tarjeta cuentan en el mes, aunque tengan proveedor. Cuenta corriente es deuda hasta el pago. Vacío = gasto suelto anterior, cuenta en el mes.';
comment on column public.space_expenses.supplier_id is
  'Proveedor de la factura. Con cuenta corriente suma deuda. Con efectivo, transferencia o tarjeta solo sirve para filtrar.';
comment on column public.event_expenses.method is
  'Medio del gasto del evento: efectivo, transferencia o tarjeta. Vacío en gastos anteriores.';
