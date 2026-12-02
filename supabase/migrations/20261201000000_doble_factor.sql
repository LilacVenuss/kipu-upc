-- ===================== DOBLE FACTOR (código al correo) =====================
-- Tras la contraseña, login-dni envía un código de 6 dígitos; solo al ingresarlo crea la sesión y la marca como verificada.
-- Una sesión obtenida directo de Auth (la clave pública está en el navegador) no está marcada: RLS no le muestra nada
-- y las Edge Functions la rechazan (quien() en _shared/db.ts).

-- Código pendiente por persona (solo su hash). Sin políticas: solo lo usa service_role.
create table codigo_ingreso (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  hash text not null,
  rol text,
  expira timestamptz not null,
  enviado_en timestamptz not null default now(),
  intentos int not null default 0
);
alter table codigo_ingreso enable row level security;

-- Sesiones que pasaron por el código. Al cerrar sesión o vencer, Auth borra la sesión y la fila se va con ella.
create table sesion_verificada (
  sesion_id uuid primary key references auth.sessions (id) on delete cascade
);
alter table sesion_verificada enable row level security;

create function sesion_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from sesion_verificada where sesion_id = (auth.jwt() ->> 'session_id')::uuid)
$$;
revoke execute on function sesion_ok from public, anon;
grant execute on function sesion_ok to authenticated;

-- Restrictiva: se suma (AND) a las políticas que ya tiene cada tabla. anon no cambia.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and rowsecurity
    and tablename not in ('codigo_ingreso', 'sesion_verificada')
  loop
    execute format('create policy "segundo factor" on public.%I as restrictive for all to authenticated using (sesion_ok()) with check (sesion_ok())', t);
  end loop;
end $$;

create policy "segundo factor" on storage.objects as restrictive for all to authenticated
  using (sesion_ok()) with check (sesion_ok());
