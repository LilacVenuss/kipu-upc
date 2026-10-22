-- Kipu: base de datos (modelo en 3FN) con seguridad por filas (RLS).
-- Ejecutar una vez en Supabase: SQL Editor → New query → pegar → Run.
--
-- Contraseñas: las guarda Supabase Auth (auth.users). Una persona = un usuario de Auth con su correo real;
-- sus roles son filas en CUENTA. Las operaciones que crean usuarios o calculan dinero (registro, postulaciones,
-- compras, pagos) las hacen Edge Functions con la service_role, que salta RLS: aquí solo se permiten lecturas
-- y las ediciones simples que la app hace directamente.

-- ===================== TABLAS =====================

create table moneda (
  codigo char(3) primary key,
  nombre varchar(20) not null,
  simbolo varchar(4) not null
);

-- Una persona por DNI. usuario_id es su usuario de Supabase Auth (null si una tienda la registró y aún no creó su cuenta).
create table persona (
  dni varchar(12) primary key check (dni ~ '^\d{8,12}$'),
  usuario_id uuid unique references auth.users (id) on delete set null,
  nombres varchar(100) not null,
  apellidos varchar(100) not null,
  fecha_nacimiento date,
  correo varchar(120),
  celular varchar(12),
  direccion varchar(200)
);
-- Un correo pertenece a un solo DNI (sin distinguir mayúsculas): con él se recupera la contraseña
create unique index persona_correo_unico on persona (lower(correo));

create table tienda (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(120) not null,
  rubro varchar(50) not null,
  ruc char(11) check (ruc ~ '^\d{11}$'),
  correo varchar(120),
  ciudad varchar(60),
  distrito varchar(60),
  direccion varchar(200),
  telefono varchar(15),
  estado text not null default 'ACTIVA' check (estado in ('ACTIVA', 'INACTIVA')),
  creada_en timestamptz not null default now()
);

-- Roles de cada persona. Un DNI tiene como máximo una cuenta por rol.
create table cuenta (
  dni varchar(12) not null references persona (dni) on delete cascade,
  rol text not null check (rol in ('ADMIN_SISTEMA', 'ADMIN_NEGOCIO', 'CLIENTE')),
  tienda_id uuid references tienda (id) on delete cascade,
  primary key (dni, rol),
  check ((rol = 'ADMIN_NEGOCIO') = (tienda_id is not null))
);
create index cuenta_tienda on cuenta (tienda_id);

-- Solicitudes de registro de negocio. usuario_id: usuario de Auth creado al enviarla (si la persona aún no tenía cuenta),
-- para borrarlo si se deniega.
create table postulacion (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  nombres varchar(100) not null,
  apellidos varchar(100) not null,
  dni char(8) not null unique,
  correo varchar(120) not null,
  celular char(9) not null,
  negocio varchar(120) not null,
  ruc char(11) check (ruc ~ '^\d{11}$'),
  rubro varchar(50) not null,
  ciudad varchar(60) not null,
  distrito varchar(60) not null,
  direccion varchar(200) not null,
  usuario_id uuid references auth.users (id) on delete set null
);

create table item_catalogo (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references tienda (id) on delete cascade,
  tipo text not null check (tipo in ('PRODUCTO', 'SERVICIO')),
  nombre varchar(120) not null,
  descripcion text,
  imagen_url varchar(255),
  proveedor varchar(120),
  precio_contado numeric(12, 2) not null check (precio_contado > 0),
  precio_credito numeric(12, 2) not null check (precio_credito > 0),
  estado text not null default 'ACTIVO' check (estado in ('ACTIVO', 'INACTIVO'))
);
create index item_tienda on item_catalogo (tienda_id);

-- Solo existe si item_catalogo.tipo = 'PRODUCTO' (los servicios no tienen stock)
create table producto (
  item_id uuid primary key references item_catalogo (id) on delete cascade,
  marca varchar(80),
  unidad_medida varchar(20) not null,
  stock integer not null check (stock >= 0)
);

create table item_modalidad (
  item_id uuid not null references item_catalogo (id) on delete cascade,
  modalidad text not null check (modalidad in ('AL_CORTE', 'EN_MESES')),
  primary key (item_id, modalidad)
);

-- Un cliente es una persona dentro de una tienda, con sus condiciones de crédito.
create table cliente (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references tienda (id) on delete cascade,
  dni varchar(12) not null references persona (dni),
  moneda char(3) not null references moneda (codigo),
  tipo_tasa text not null check (tipo_tasa in ('NOMINAL', 'EFECTIVA')),
  periodo_tasa text not null check (periodo_tasa in ('ANUAL', 'MENSUAL')),
  capitalizacion text check (capitalizacion in ('DIARIA', 'MENSUAL')),
  tasa numeric(12, 7) not null check (tasa > 0),
  tipo_tasa_moratoria text not null check (tipo_tasa_moratoria in ('NOMINAL', 'EFECTIVA')),
  periodo_tasa_moratoria text not null check (periodo_tasa_moratoria in ('ANUAL', 'MENSUAL')),
  capitalizacion_moratoria text check (capitalizacion_moratoria in ('DIARIA', 'MENSUAL')),
  tasa_moratoria numeric(12, 7) not null check (tasa_moratoria > 0),
  limite_credito numeric(12, 2) not null check (limite_credito > 0),
  max_meses smallint not null check (max_meses >= 1),
  dia_corte smallint not null check (dia_corte between 1 and 28),
  dia_pago smallint not null check (dia_pago between 1 and 28),
  -- Interés moratorio cargado y pendiente
  mora numeric(12, 2) not null default 0 check (mora >= 0),
  unique (tienda_id, dni),
  check (dia_corte <> dia_pago),
  -- La capitalización solo aplica (y es obligatoria) con tasa nominal
  check ((tipo_tasa = 'NOMINAL') = (capitalizacion is not null)),
  check ((tipo_tasa_moratoria = 'NOMINAL') = (capitalizacion_moratoria is not null))
);
create index cliente_dni on cliente (dni);

-- Pago siempre total: cancela todas las compras vigentes del cliente (compra.pago_id)
create table pago (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references cliente (id) on delete cascade,
  fecha date not null default current_date,
  moneda char(3) not null references moneda (codigo),
  total numeric(12, 2) not null check (total > 0)
);
create index pago_cliente on pago (cliente_id);

-- Orden de aplicación: MORA → INTERES → CAPITAL
create table pago_detalle (
  pago_id uuid not null references pago (id) on delete cascade,
  concepto text not null check (concepto in ('MORA', 'INTERES', 'CAPITAL')),
  monto numeric(12, 2) not null check (monto >= 0),
  primary key (pago_id, concepto)
);

-- Las tasas se copian del cliente al comprar: editarlas después no cambia compras pasadas
create table compra (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references cliente (id) on delete cascade,
  pago_id uuid references pago (id) on delete set null,
  fecha date not null default current_date,
  total numeric(12, 2) not null check (total > 0),
  moneda char(3) not null references moneda (codigo),
  modalidad text not null check (modalidad in ('AL_CORTE', 'EN_MESES')),
  plazo smallint check (plazo >= 1),
  fecha_corte date not null,
  fecha_pago date not null,
  interes_previo numeric(12, 2),
  tipo_tasa text not null,
  periodo_tasa text not null,
  capitalizacion text,
  tasa numeric(12, 7) not null,
  tipo_tasa_moratoria text not null,
  periodo_tasa_moratoria text not null,
  capitalizacion_moratoria text,
  tasa_moratoria numeric(12, 7) not null,
  creada_en timestamptz not null default now(),
  check ((modalidad = 'EN_MESES') = (plazo is not null))
);
create index compra_cliente on compra (cliente_id);
create index compra_pago on compra (pago_id);

-- item_id queda en null si se elimina el ítem: la línea conserva su copia de nombre, tipo y precio
create table compra_item (
  compra_id uuid not null references compra (id) on delete cascade,
  linea smallint not null,
  item_id uuid references item_catalogo (id) on delete set null,
  nombre varchar(120) not null,
  tipo text not null check (tipo in ('PRODUCTO', 'SERVICIO')),
  cantidad integer not null check (cantidad > 0),
  precio_credito numeric(12, 2) not null check (precio_credito > 0),
  primary key (compra_id, linea)
);

-- Cronograma acordado al comprar (método francés; pago al corte = 1 cuota)
create table cuota (
  compra_id uuid not null references compra (id) on delete cascade,
  numero smallint not null check (numero >= 1),
  fecha_vencimiento date not null,
  interes numeric(12, 2) not null,
  amortizacion numeric(12, 2) not null,
  saldo numeric(12, 2) not null,
  primary key (compra_id, numero)
);

insert into moneda (codigo, nombre, simbolo) values
  ('PEN', 'Soles', 'S/'),
  ('USD', 'Dólares', 'US$');

-- ===================== FUNCIONES DE AYUDA PARA RLS =====================
-- security definer: leen persona/cuenta sin depender de sus propias reglas (evita recursión)

create function mi_dni() returns varchar
language sql stable security definer set search_path = public as $$
  select dni from persona where usuario_id = auth.uid()
$$;

create function tengo_rol(r text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cuenta where dni = mi_dni() and rol = r)
$$;

-- Tienda que administra quien inició sesión (solo si está activa)
create function mi_tienda() returns uuid
language sql stable security definer set search_path = public as $$
  select c.tienda_id from cuenta c join tienda t on t.id = c.tienda_id
  where c.dni = mi_dni() and c.rol = 'ADMIN_NEGOCIO' and t.estado = 'ACTIVA'
$$;

-- ¿El cliente es de mi tienda (admin) o soy yo (cliente)?
create function puedo_ver_cliente(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cliente where id = cid and (tienda_id = mi_tienda() or dni = mi_dni()))
$$;

create function puedo_ver_compra(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from compra where id = cid and puedo_ver_cliente(cliente_id))
$$;

create function puedo_ver_pago(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pago where id = pid and puedo_ver_cliente(cliente_id))
$$;

revoke execute on function mi_dni, tengo_rol, mi_tienda, puedo_ver_cliente, puedo_ver_compra, puedo_ver_pago from public, anon;
grant execute on function mi_dni, tengo_rol, mi_tienda, puedo_ver_cliente, puedo_ver_compra, puedo_ver_pago to authenticated;

-- ===================== SEGURIDAD POR FILAS (RLS) =====================

alter table moneda enable row level security;
alter table persona enable row level security;
alter table tienda enable row level security;
alter table cuenta enable row level security;
alter table postulacion enable row level security;
alter table item_catalogo enable row level security;
alter table producto enable row level security;
alter table item_modalidad enable row level security;
alter table cliente enable row level security;
alter table pago enable row level security;
alter table pago_detalle enable row level security;
alter table compra enable row level security;
alter table compra_item enable row level security;
alter table cuota enable row level security;

-- Moneda: catálogo público
create policy "todos leen monedas" on moneda for select using (true);

-- Persona: cada uno la suya; el admin de negocio, la de sus clientes
create policy "leo mi persona" on persona for select to authenticated using (usuario_id = auth.uid());
create policy "negocio lee a sus clientes" on persona for select to authenticated
  using (exists (select 1 from cliente c where c.dni = persona.dni and c.tienda_id = mi_tienda()));
create policy "edito mi persona" on persona for update to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
-- El negocio puede corregir datos de un cliente suyo que aún no tiene cuenta propia
create policy "negocio edita cliente sin cuenta" on persona for update to authenticated
  using (usuario_id is null and exists (select 1 from cliente c where c.dni = persona.dni and c.tienda_id = mi_tienda()))
  with check (usuario_id is null);

-- Cuenta: cada uno ve sus roles; el admin del sistema ve todas
create policy "leo mis cuentas" on cuenta for select to authenticated using (dni = mi_dni());
create policy "sistema lee cuentas" on cuenta for select to authenticated using (tengo_rol('ADMIN_SISTEMA'));

-- Tienda: el sistema administra todas; el negocio ve la suya; el cliente, las que lo registraron
create policy "sistema lee tiendas" on tienda for select to authenticated using (tengo_rol('ADMIN_SISTEMA'));
create policy "sistema edita tiendas" on tienda for update to authenticated
  using (tengo_rol('ADMIN_SISTEMA')) with check (tengo_rol('ADMIN_SISTEMA'));
create policy "negocio lee su tienda" on tienda for select to authenticated using (id = mi_tienda());
create policy "cliente lee sus tiendas" on tienda for select to authenticated
  using (exists (select 1 from cliente c where c.tienda_id = tienda.id and c.dni = mi_dni()));

-- Postulaciones: solo el admin del sistema las ve (se envían, aceptan y deniegan por Edge Function)
create policy "sistema lee postulaciones" on postulacion for select to authenticated using (tengo_rol('ADMIN_SISTEMA'));

-- Catálogo: el negocio administra el de su tienda
create policy "negocio maneja su catalogo" on item_catalogo for all to authenticated
  using (tienda_id = mi_tienda()) with check (tienda_id = mi_tienda());
create policy "negocio maneja sus productos" on producto for all to authenticated
  using (exists (select 1 from item_catalogo i where i.id = producto.item_id and i.tienda_id = mi_tienda()))
  with check (exists (select 1 from item_catalogo i where i.id = producto.item_id and i.tienda_id = mi_tienda()));
create policy "negocio maneja modalidades" on item_modalidad for all to authenticated
  using (exists (select 1 from item_catalogo i where i.id = item_modalidad.item_id and i.tienda_id = mi_tienda()))
  with check (exists (select 1 from item_catalogo i where i.id = item_modalidad.item_id and i.tienda_id = mi_tienda()));

-- Clientes: el negocio ve y edita los suyos; la persona ve sus registros en todas las tiendas
create policy "veo clientes" on cliente for select to authenticated using (tienda_id = mi_tienda() or dni = mi_dni());
create policy "negocio edita sus clientes" on cliente for update to authenticated
  using (tienda_id = mi_tienda()) with check (tienda_id = mi_tienda());

-- Compras, cuotas y pagos: solo lectura (se registran por Edge Function)
create policy "veo compras" on compra for select to authenticated using (puedo_ver_cliente(cliente_id));
create policy "veo items de compras" on compra_item for select to authenticated using (puedo_ver_compra(compra_id));
create policy "veo cuotas" on cuota for select to authenticated using (puedo_ver_compra(compra_id));
create policy "veo pagos" on pago for select to authenticated using (puedo_ver_cliente(cliente_id));
create policy "veo detalle de pagos" on pago_detalle for select to authenticated using (puedo_ver_pago(pago_id));

-- ===================== IMÁGENES DE PRODUCTOS =====================
-- Bucket público "productos"; cada tienda sube en su carpeta: productos/<tienda_id>/<archivo>

insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
on conflict (id) do nothing;

create policy "negocio sube imagenes" on storage.objects for insert to authenticated
  with check (bucket_id = 'productos' and (storage.foldername(name))[1] = mi_tienda()::text);
create policy "negocio cambia imagenes" on storage.objects for update to authenticated
  using (bucket_id = 'productos' and (storage.foldername(name))[1] = mi_tienda()::text);
create policy "negocio borra imagenes" on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and (storage.foldername(name))[1] = mi_tienda()::text);
