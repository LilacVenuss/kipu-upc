-- Operaciones que deben guardarse completas o no guardarse (una transacción cada una).
-- Las llaman solo las Edge Functions (service_role), después de validar y calcular en TypeScript.
-- Los errores se lanzan como 'CODIGO:detalle' para que la función los traduzca a mensajes.

-- Compra: (cliente nuevo) + compra + ítems + cuotas + descuento de stock
create function registrar_compra(p jsonb) returns uuid
language plpgsql set search_path = public as $$
declare
  v_cliente uuid := (p ->> 'cliente_id')::uuid;
  v_compra uuid;
  it jsonb;
  n int := 0;
begin
  if jsonb_typeof(p -> 'cliente_nuevo') = 'object' then
    -- Si la persona ya existe (otra tienda o cuenta propia) se conservan sus datos
    insert into persona (dni, nombres, apellidos, fecha_nacimiento, celular, direccion)
    select x.dni, x.nombres, x.apellidos, x.fecha_nacimiento, x.celular, x.direccion
    from jsonb_populate_record(null::persona, p -> 'cliente_nuevo' -> 'persona') x
    on conflict (dni) do nothing;

    insert into cliente (tienda_id, dni, moneda, tipo_tasa, periodo_tasa, capitalizacion, tasa, tipo_tasa_moratoria,
      periodo_tasa_moratoria, capitalizacion_moratoria, tasa_moratoria, limite_credito, max_meses, dia_corte, dia_pago)
    select x.tienda_id, x.dni, x.moneda, x.tipo_tasa, x.periodo_tasa, x.capitalizacion, x.tasa, x.tipo_tasa_moratoria,
      x.periodo_tasa_moratoria, x.capitalizacion_moratoria, x.tasa_moratoria, x.limite_credito, x.max_meses, x.dia_corte, x.dia_pago
    from jsonb_populate_record(null::cliente, p -> 'cliente_nuevo' -> 'cliente') x
    returning id into v_cliente;
  end if;

  insert into compra (cliente_id, fecha, total, moneda, modalidad, plazo, fecha_corte, fecha_pago, interes_previo,
    tipo_tasa, periodo_tasa, capitalizacion, tasa, tipo_tasa_moratoria, periodo_tasa_moratoria, capitalizacion_moratoria, tasa_moratoria)
  select v_cliente, x.fecha, x.total, x.moneda, x.modalidad, x.plazo, x.fecha_corte, x.fecha_pago, x.interes_previo,
    x.tipo_tasa, x.periodo_tasa, x.capitalizacion, x.tasa, x.tipo_tasa_moratoria, x.periodo_tasa_moratoria, x.capitalizacion_moratoria, x.tasa_moratoria
  from jsonb_populate_record(null::compra, p -> 'compra') x
  returning id into v_compra;

  for it in select * from jsonb_array_elements(p -> 'items') loop
    n := n + 1;
    insert into compra_item (compra_id, linea, item_id, nombre, tipo, cantidad, precio_credito)
    values (v_compra, n, (it ->> 'item_id')::uuid, it ->> 'nombre', it ->> 'tipo', (it ->> 'cantidad')::int, (it ->> 'precio_credito')::numeric);
    -- Stock simple: solo productos; se descuenta solo si alcanza (evita vender de más con dos compras a la vez)
    if it ->> 'tipo' = 'PRODUCTO' then
      update producto set stock = stock - (it ->> 'cantidad')::int
      where item_id = (it ->> 'item_id')::uuid and stock >= (it ->> 'cantidad')::int;
      if not found then
        raise exception 'SIN_STOCK:%', it ->> 'nombre';
      end if;
    end if;
  end loop;

  insert into cuota (compra_id, numero, fecha_vencimiento, interes, amortizacion, saldo)
  select v_compra, x.numero, x.fecha_vencimiento, x.interes, x.amortizacion, x.saldo
  from jsonb_populate_recordset(null::cuota, p -> 'cuotas') x;

  return v_compra;
end
$$;

-- Pago total: pago + detalle (mora → interés → capital) + compras canceladas + mora en 0
create function registrar_pago(p jsonb) returns uuid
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

  update cliente set mora = 0 where id = v_cliente;
  return v_pago;
end
$$;

-- Aceptar postulación: tienda + persona + cuentas (negocio y cliente) y se borra la solicitud
create function aceptar_postulacion(pid uuid) returns uuid
language plpgsql set search_path = public as $$
declare
  p postulacion;
  v_tienda uuid;
begin
  select * into p from postulacion where id = pid for update;
  if not found then
    raise exception 'NO_ENCONTRADO:';
  end if;
  if exists (select 1 from cuenta where dni = p.dni and rol = 'ADMIN_NEGOCIO') then
    raise exception 'USUARIO_EXISTE:';
  end if;

  insert into tienda (nombre, rubro, ruc, correo, ciudad, distrito, direccion, telefono)
  values (p.negocio, p.rubro, p.ruc, p.correo, p.ciudad, p.distrito, p.direccion, p.celular)
  returning id into v_tienda;

  -- Si ya existía (cliente con cuenta o registrado por una tienda) se completan solo los datos que faltan
  insert into persona (dni, usuario_id, nombres, apellidos, correo, celular)
  values (p.dni, p.usuario_id, p.nombres, p.apellidos, p.correo, p.celular)
  on conflict (dni) do update set
    usuario_id = coalesce(persona.usuario_id, excluded.usuario_id),
    correo = coalesce(persona.correo, excluded.correo),
    celular = coalesce(persona.celular, excluded.celular);

  insert into cuenta (dni, rol, tienda_id) values (p.dni, 'ADMIN_NEGOCIO', v_tienda);
  insert into cuenta (dni, rol) values (p.dni, 'CLIENTE') on conflict do nothing;

  delete from postulacion where id = pid;
  return v_tienda;
end
$$;

revoke execute on function registrar_compra, registrar_pago, aceptar_postulacion from public, anon, authenticated;
grant execute on function registrar_compra, registrar_pago, aceptar_postulacion to service_role;
