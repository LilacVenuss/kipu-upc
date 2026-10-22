-- El interés moratorio ya no se guarda: se calcula con la tasa moratoria de cada compra
-- y los días de atraso de sus cuotas vencidas (Edge Functions y app). Dato derivado → fuera de la tabla (3FN).

alter table cliente drop column mora;

-- Pago total: pago + detalle (mora → interés → capital) + compras canceladas
create or replace function registrar_pago(p jsonb) returns uuid
language plpgsql set search_path = public as $$
declare
  v_pago uuid;
  v_cliente uuid := (p ->> 'cliente_id')::uuid;
  v_esperadas int := jsonb_array_length(p -> 'compras');
  v_canceladas int;
begin
  insert into pago (cliente_id, fecha, moneda, total)
  values (v_cliente, (p ->> 'fecha')::date, p ->> 'moneda', (p ->> 'total')::numeric)
  returning id into v_pago;

  insert into pago_detalle (pago_id, concepto, monto)
  select v_pago, x.concepto, x.monto from jsonb_populate_recordset(null::pago_detalle, p -> 'detalle') x;

  update compra set pago_id = v_pago
  where cliente_id = v_cliente and pago_id is null
    and id in (select (jsonb_array_elements_text(p -> 'compras'))::uuid);
  get diagnostics v_canceladas = row_count;
  -- Si otra operación cambió la deuda mientras tanto, no se cobra un monto desactualizado
  if v_canceladas <> v_esperadas then
    raise exception 'DEUDA_CAMBIO:';
  end if;

  return v_pago;
end
$$;

revoke execute on function registrar_pago from public, anon, authenticated;
grant execute on function registrar_pago to service_role;
