-- Fútbol Élite AQP · esquema principal
-- Ejecutar en Supabase (SQL Editor o `supabase db push`). Idempotente en lo posible.

-- ───────────────────────── utilidades ─────────────────────────

create or replace function public.hoy() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Lima')::date
$$;

-- ───────────────────────── tablas ─────────────────────────

create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombres text not null default '' check (char_length(nombres) <= 80),
  apellidos text not null default '' check (char_length(apellidos) <= 80),
  dni text check (dni is null or dni ~ '^[0-9]{8}$'),
  celular text check (celular is null or celular ~ '^9[0-9]{8}$'),
  rol text not null default 'padre' check (rol in ('padre', 'personal', 'admin')),
  creado_en timestamptz not null default now()
);

create table if not exists public.sedes (
  id text primary key,
  nombre text not null,            -- "Yanahuara"
  cancha text not null,            -- "Arena Green"
  direccion text not null,         -- "Puente Bajo Grau"
  distrito text not null,
  lat double precision,
  lng double precision,
  maps_url text,
  -- [{ "plan_id": "libre-varones", "dias": [1,3], "inicio": "19:00", "fin": "20:00", "referencial": false }]
  horarios jsonb not null default '[]'::jsonb,
  activa boolean not null default true,
  orden int not null default 0
);

create table if not exists public.planes (
  id text primary key,
  nombre text not null,
  descripcion text not null default '',
  edad_min int not null check (edad_min between 3 and 99),
  edad_max int not null check (edad_max between 3 and 99),
  especialidad boolean not null default false,   -- p. ej. arqueros: se elige aparte de la edad
  clases int not null check (clases between 1 and 40),
  precio numeric(8,2) not null check (precio >= 0),
  referencial boolean not null default true,
  activo boolean not null default true,
  orden int not null default 0,
  check (edad_min <= edad_max)
);

create table if not exists public.ajustes (
  clave text primary key,
  valor jsonb not null,
  actualizado_en timestamptz not null default now()
);

create table if not exists public.alumnos (
  id uuid primary key default gen_random_uuid(),
  apoderado_id uuid references public.perfiles (id) on delete set null,
  apoderado_nombre text check (char_length(apoderado_nombre) <= 120),
  apoderado_celular text check (apoderado_celular is null or apoderado_celular ~ '^9[0-9]{8}$'),
  nombres text not null check (char_length(nombres) between 2 and 80),
  apellidos text not null check (char_length(apellidos) between 2 and 80),
  fecha_nacimiento date not null,
  sede_id text not null references public.sedes (id),
  plan_id text not null references public.planes (id),
  codigo text not null unique,
  matricula_pagada boolean not null default false,
  clases_restantes int not null default 0 check (clases_restantes >= 0),
  vence date,
  activo boolean not null default true,
  notas text check (char_length(notas) <= 500),
  creado_en timestamptz not null default now()
);
create index if not exists alumnos_apoderado_idx on public.alumnos (apoderado_id);

create table if not exists public.pagos (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.alumnos (id) on delete cascade,
  apoderado_id uuid references public.perfiles (id) on delete set null,
  plan_id text not null references public.planes (id),
  mensualidad numeric(8,2) not null,
  matricula numeric(8,2) not null default 0,
  monto numeric(8,2) not null,
  metodo text not null check (metodo in ('yape', 'plin', 'transferencia', 'efectivo')),
  captura_path text,
  estado text not null default 'revision' check (estado in ('revision', 'aprobado', 'rechazado')),
  motivo_rechazo text check (char_length(motivo_rechazo) <= 300),
  presencial boolean not null default false,
  acepto_condiciones boolean not null default false,
  periodo_inicio date,
  periodo_fin date,
  creado_en timestamptz not null default now(),
  revisado_por uuid references public.perfiles (id),
  revisado_en timestamptz
);
create index if not exists pagos_alumno_idx on public.pagos (alumno_id);
create index if not exists pagos_estado_idx on public.pagos (estado, creado_en desc);
-- Un solo pago en revisión por alumno
create unique index if not exists pagos_un_pendiente on public.pagos (alumno_id) where estado = 'revision';

create table if not exists public.asistencias (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.alumnos (id) on delete cascade,
  sede_id text not null references public.sedes (id),
  fecha date not null default public.hoy(),
  registrado_en timestamptz not null default now(),
  registrado_por uuid references public.perfiles (id),
  valida boolean not null,
  motivo text
);
create index if not exists asistencias_fecha_idx on public.asistencias (fecha desc);
create unique index if not exists asistencias_una_por_dia on public.asistencias (alumno_id, fecha) where valida;

create table if not exists public.clases_prueba (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  edad int not null check (edad between 4 and 70),
  celular text not null check (celular ~ '^9[0-9]{8}$'),
  correo text check (correo is null or correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  sede_id text not null references public.sedes (id),
  plan_id text references public.planes (id),
  turno text not null check (char_length(turno) <= 120),
  fecha date,
  estado text not null default 'nueva' check (estado in ('nueva', 'contactada', 'asistio', 'inscrito', 'descartada')),
  recordatorio_enviado boolean not null default false,
  creado_en timestamptz not null default now()
);
create index if not exists clases_prueba_creado_idx on public.clases_prueba (creado_en desc);

create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  precio numeric(8,2) not null check (precio >= 0),
  stock int not null default 0 check (stock >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table if not exists public.ventas (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos (id),
  cantidad int not null check (cantidad between 1 and 100),
  precio_unitario numeric(8,2) not null,
  total numeric(8,2) not null,
  metodo text not null check (metodo in ('efectivo', 'yape', 'plin', 'transferencia')),
  registrado_por uuid references public.perfiles (id),
  creado_en timestamptz not null default now()
);

-- ───────────────────────── roles y helpers ─────────────────────────

create or replace function public.es_personal() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles where id = auth.uid() and rol in ('personal', 'admin')
  )
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin')
$$;

create or replace function public.estado_alumno(p_activo boolean, p_vence date, p_clases int)
returns text language sql stable set search_path = '' as $$
  select case
    when not p_activo then 'inactivo'
    when p_vence is null or p_vence < public.hoy() or p_clases <= 0 then 'sin_mensualidad'
    when p_vence <= public.hoy() + 5 then 'por_vencer'
    else 'al_dia'
  end
$$;

create or replace function public.edad_en(p_nacimiento date, p_fecha date default null)
returns int language sql stable set search_path = '' as $$
  select extract(year from age(coalesce(p_fecha, public.hoy()), p_nacimiento))::int
$$;

-- Código del carnet: FE- + 8 caracteres sin ambigüedad (sin 0/O, 1/I)
create or replace function public.nuevo_codigo() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alfabeto constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  c text;
begin
  loop
    c := 'FE-';
    for i in 1..8 loop
      c := c || substr(alfabeto, 1 + (get_byte(uuid_send(gen_random_uuid()), 3) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.alumnos where codigo = c);
  end loop;
  return c;
end $$;

create or replace function public.alumnos_set_codigo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.codigo is null or new.codigo = '' then
    new.codigo := public.nuevo_codigo();
  end if;
  return new;
end $$;

drop trigger if exists alumnos_codigo on public.alumnos;
create trigger alumnos_codigo before insert on public.alumnos
  for each row execute function public.alumnos_set_codigo();

-- Perfil automático al crear la cuenta
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombres, apellidos, celular)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nombres', ''), 80),
    left(coalesce(new.raw_user_meta_data ->> 'apellidos', ''), 80),
    case when (new.raw_user_meta_data ->> 'celular') ~ '^9[0-9]{8}$'
         then new.raw_user_meta_data ->> 'celular' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

-- Nadie cambia su propio rol (solo un admin, o el SQL Editor)
create or replace function public.proteger_rol() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.rol is distinct from old.rol and auth.uid() is not null and not public.es_admin() then
    raise exception 'No tienes permiso para cambiar el rol.' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists perfiles_rol on public.perfiles;
create trigger perfiles_rol before update on public.perfiles
  for each row execute function public.proteger_rol();

-- ───────────────────────── vista de alumnos ─────────────────────────

create or replace view public.v_alumnos with (security_invoker = on) as
select
  a.*,
  public.estado_alumno(a.activo, a.vence, a.clases_restantes) as estado,
  public.edad_en(a.fecha_nacimiento) as edad,
  p.nombre as plan_nombre,
  p.precio as plan_precio,
  p.clases as plan_clases,
  s.nombre as sede_nombre,
  coalesce(nullif(trim(pf.nombres || ' ' || pf.apellidos), ''), a.apoderado_nombre) as apoderado,
  coalesce(pf.celular, a.apoderado_celular) as celular_contacto
from public.alumnos a
join public.planes p on p.id = a.plan_id
join public.sedes s on s.id = a.sede_id
left join public.perfiles pf on pf.id = a.apoderado_id;

-- ───────────────────────── RLS ─────────────────────────

alter table public.perfiles enable row level security;
alter table public.sedes enable row level security;
alter table public.planes enable row level security;
alter table public.ajustes enable row level security;
alter table public.alumnos enable row level security;
alter table public.pagos enable row level security;
alter table public.asistencias enable row level security;
alter table public.clases_prueba enable row level security;
alter table public.productos enable row level security;
alter table public.ventas enable row level security;

drop policy if exists perfiles_leer on public.perfiles;
create policy perfiles_leer on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or public.es_personal());
drop policy if exists perfiles_editar on public.perfiles;
create policy perfiles_editar on public.perfiles for update to authenticated
  using (id = (select auth.uid()) or public.es_admin())
  with check (id = (select auth.uid()) or public.es_admin());

-- Catálogo público
drop policy if exists sedes_leer on public.sedes;
create policy sedes_leer on public.sedes for select to anon, authenticated using (activa or public.es_personal());
drop policy if exists sedes_admin on public.sedes;
create policy sedes_admin on public.sedes for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists planes_leer on public.planes;
create policy planes_leer on public.planes for select to anon, authenticated using (activo or public.es_personal());
drop policy if exists planes_admin on public.planes;
create policy planes_admin on public.planes for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists ajustes_leer on public.ajustes;
create policy ajustes_leer on public.ajustes for select to anon, authenticated using (true);
drop policy if exists ajustes_admin on public.ajustes;
create policy ajustes_admin on public.ajustes for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists productos_leer on public.productos;
create policy productos_leer on public.productos for select to authenticated using (public.es_personal());
drop policy if exists productos_admin_ins on public.productos;
create policy productos_admin_ins on public.productos for insert to authenticated with check (public.es_admin());
drop policy if exists productos_admin_upd on public.productos;
create policy productos_admin_upd on public.productos for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- Datos de familias: cada padre lo suyo, el personal todo
drop policy if exists alumnos_leer on public.alumnos;
create policy alumnos_leer on public.alumnos for select to authenticated
  using (apoderado_id = (select auth.uid()) or public.es_personal());
drop policy if exists alumnos_personal_upd on public.alumnos;
create policy alumnos_personal_upd on public.alumnos for update to authenticated
  using (public.es_personal()) with check (public.es_personal());

drop policy if exists pagos_leer on public.pagos;
create policy pagos_leer on public.pagos for select to authenticated
  using (apoderado_id = (select auth.uid()) or public.es_personal());

drop policy if exists asistencias_leer on public.asistencias;
create policy asistencias_leer on public.asistencias for select to authenticated
  using (
    public.es_personal()
    or exists (select 1 from public.alumnos a where a.id = alumno_id and a.apoderado_id = (select auth.uid()))
  );

drop policy if exists clases_prueba_leer on public.clases_prueba;
create policy clases_prueba_leer on public.clases_prueba for select to authenticated using (public.es_personal());
drop policy if exists clases_prueba_upd on public.clases_prueba;
create policy clases_prueba_upd on public.clases_prueba for update to authenticated
  using (public.es_personal()) with check (public.es_personal());

drop policy if exists ventas_leer on public.ventas;
create policy ventas_leer on public.ventas for select to authenticated using (public.es_personal());

-- Las escrituras sensibles pasan solo por funciones del servidor
-- Permisos explícitos: los proyectos nuevos de Supabase ya no los dan por defecto.
-- RLS sigue decidiendo qué filas ve cada uno; esto solo abre la puerta de cada tabla.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.sedes, public.planes, public.ajustes to anon;
grant select on public.perfiles, public.sedes, public.planes, public.ajustes, public.productos,
  public.alumnos, public.pagos, public.asistencias, public.clases_prueba, public.ventas to authenticated;
grant update on public.sedes, public.planes, public.ajustes to authenticated;
grant insert, update on public.productos to authenticated;
grant all on all tables in schema public to service_role;

revoke insert, update, delete on public.alumnos, public.pagos, public.asistencias, public.clases_prueba, public.ventas from anon, authenticated;
grant update (activo, notas, sede_id, plan_id) on public.alumnos to authenticated;
grant update (estado) on public.clases_prueba to authenticated;
revoke update on public.perfiles from anon, authenticated;
grant update (nombres, apellidos, dni, celular) on public.perfiles to authenticated;
revoke insert, delete on public.perfiles, public.sedes, public.planes, public.ajustes from anon, authenticated;
revoke all on public.productos from anon;
revoke delete on public.productos from authenticated;
grant select on public.v_alumnos to authenticated;
revoke all on public.v_alumnos from anon;

-- ───────────────────────── funciones del servidor ─────────────────────────

create or replace function public.crear_clase_prueba(
  p_nombre text, p_edad int, p_celular text, p_sede text,
  p_plan text default null, p_turno text default '', p_fecha date default null, p_correo text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  p_nombre := trim(p_nombre);
  p_celular := regexp_replace(coalesce(p_celular, ''), '\D', '', 'g');
  if char_length(p_nombre) < 2 then raise exception 'Escribe el nombre del alumno.' using errcode = '22023'; end if;
  if p_edad is null or p_edad < 4 or p_edad > 70 then raise exception 'La edad debe estar entre 4 y 70 años.' using errcode = '22023'; end if;
  if p_celular !~ '^9[0-9]{8}$' then raise exception 'El celular debe tener 9 dígitos y empezar con 9.' using errcode = '22023'; end if;
  if not exists (select 1 from public.sedes where id = p_sede and activa) then raise exception 'Elige una sede válida.' using errcode = '22023'; end if;
  if p_fecha is not null and (p_fecha < public.hoy() or p_fecha > public.hoy() + 60) then
    raise exception 'Elige una fecha dentro de los próximos 60 días.' using errcode = '22023';
  end if;
  if (select count(*) from public.clases_prueba where celular = p_celular and creado_en > now() - interval '1 day') >= 3 then
    raise exception 'Ya recibimos tus solicitudes de hoy. Te escribiremos por WhatsApp.' using errcode = '22023';
  end if;
  insert into public.clases_prueba (nombre, edad, celular, correo, sede_id, plan_id, turno, fecha)
  values (p_nombre, p_edad, p_celular, nullif(trim(p_correo), ''), p_sede,
          (select id from public.planes where id = p_plan), left(coalesce(p_turno, ''), 120), p_fecha)
  returning id into v_id;
  return v_id;
end $$;

-- Plan que le toca según la edad (sin especialidades)
create or replace function public.plan_por_edad(p_edad int) returns text
language sql stable security definer set search_path = '' as $$
  select id from public.planes
  where activo and not especialidad and p_edad between edad_min and edad_max
  order by orden limit 1
$$;

create or replace function public.registrar_alumno(
  p_nombres text, p_apellidos text, p_fecha_nacimiento date, p_sede text,
  p_plan text default null, p_apoderado_nombre text default null, p_apoderado_celular text default null
) returns public.alumnos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_personal boolean := public.es_personal();
  v_edad int;
  v_plan public.planes;
  v_alumno public.alumnos;
begin
  if v_uid is null then raise exception 'Inicia sesión para continuar.' using errcode = '42501'; end if;
  if p_fecha_nacimiento is null or p_fecha_nacimiento > public.hoy() then
    raise exception 'Revisa la fecha de nacimiento.' using errcode = '22023';
  end if;
  v_edad := public.edad_en(p_fecha_nacimiento);
  if p_plan is null then p_plan := public.plan_por_edad(v_edad); end if;
  select * into v_plan from public.planes where id = p_plan and activo;
  if v_plan.id is null then
    raise exception 'No tenemos una categoría para % años. Escríbenos por WhatsApp y te ubicamos.', v_edad using errcode = '22023';
  end if;
  if v_edad not between v_plan.edad_min and v_plan.edad_max then
    raise exception '% es para % a % años.', v_plan.nombre, v_plan.edad_min, v_plan.edad_max using errcode = '22023';
  end if;
  if not exists (select 1 from public.sedes s where s.id = p_sede and s.activa
                 and s.horarios @> jsonb_build_array(jsonb_build_object('plan_id', v_plan.id))) then
    raise exception '% no se dicta en esa sede. Elige otra sede.', v_plan.nombre using errcode = '22023';
  end if;
  if p_apoderado_celular is not null then
    p_apoderado_celular := regexp_replace(p_apoderado_celular, '\D', '', 'g');
    if p_apoderado_celular !~ '^9[0-9]{8}$' then raise exception 'El celular debe tener 9 dígitos y empezar con 9.' using errcode = '22023'; end if;
  end if;

  insert into public.alumnos (apoderado_id, apoderado_nombre, apoderado_celular, nombres, apellidos, fecha_nacimiento, sede_id, plan_id)
  values (
    case when v_personal and (p_apoderado_nombre is not null or p_apoderado_celular is not null) then null else v_uid end,
    case when v_personal then nullif(trim(p_apoderado_nombre), '') end,
    case when v_personal then p_apoderado_celular end,
    trim(p_nombres), trim(p_apellidos), p_fecha_nacimiento, p_sede, v_plan.id
  ) returning * into v_alumno;
  return v_alumno;
end $$;

create or replace function public.cotizar_pago(p_alumno uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare a public.alumnos; pl public.planes; v_mat numeric;
begin
  select * into a from public.alumnos where id = p_alumno;
  if a.id is null or (a.apoderado_id is distinct from auth.uid() and not public.es_personal()) then
    raise exception 'No encontramos a ese alumno en tu cuenta.' using errcode = '42501';
  end if;
  select * into pl from public.planes where id = a.plan_id;
  v_mat := case when a.matricula_pagada then 0
                else coalesce((select (valor ->> 'monto')::numeric from public.ajustes where clave = 'matricula'), 0) end;
  return jsonb_build_object(
    'alumno_id', a.id, 'plan_id', pl.id, 'plan', pl.nombre, 'clases', pl.clases,
    'mensualidad', pl.precio, 'matricula', v_mat, 'incluye_matricula', v_mat > 0,
    'total', pl.precio + v_mat
  );
end $$;

create or replace function public.enviar_pago(p_alumno uuid, p_metodo text, p_captura_path text, p_acepta boolean)
returns public.pagos
language plpgsql security definer set search_path = '' as $$
declare a public.alumnos; q jsonb; v_pago public.pagos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión para continuar.' using errcode = '42501'; end if;
  select * into a from public.alumnos where id = p_alumno and apoderado_id = auth.uid();
  if a.id is null then raise exception 'No encontramos a ese alumno en tu cuenta.' using errcode = '42501'; end if;
  if not a.activo then raise exception 'Este alumno está inactivo. Escríbenos por WhatsApp.' using errcode = '22023'; end if;
  if p_metodo not in ('yape', 'plin', 'transferencia') then raise exception 'Elige Yape, Plin o transferencia.' using errcode = '22023'; end if;
  if not coalesce(p_acepta, false) then raise exception 'Acepta las condiciones de pago para continuar.' using errcode = '22023'; end if;
  if p_captura_path is null or split_part(p_captura_path, '/', 1) <> auth.uid()::text
     or p_captura_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$' then
    raise exception 'Sube la captura del pago.' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'capturas' and name = p_captura_path) then
    raise exception 'No encontramos la captura. Súbela otra vez.' using errcode = '22023';
  end if;
  if exists (select 1 from public.pagos where alumno_id = a.id and estado = 'revision') then
    raise exception 'Ya hay un pago en revisión para este alumno. Te avisaremos cuando lo aprobemos.' using errcode = '22023';
  end if;
  q := public.cotizar_pago(a.id);
  insert into public.pagos (alumno_id, apoderado_id, plan_id, mensualidad, matricula, monto, metodo, captura_path, acepto_condiciones)
  values (a.id, auth.uid(), q ->> 'plan_id', (q ->> 'mensualidad')::numeric, (q ->> 'matricula')::numeric,
          (q ->> 'total')::numeric, p_metodo, p_captura_path, true)
  returning * into v_pago;
  return v_pago;
end $$;

-- Interna: activa o renueva la mensualidad
create or replace function public._activar_mensualidad(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare pg public.pagos; a public.alumnos; pl public.planes; v_inicio date; v_fin date; v_vigente boolean;
begin
  select * into pg from public.pagos where id = p_pago;
  select * into a from public.alumnos where id = pg.alumno_id for update;
  select * into pl from public.planes where id = pg.plan_id;
  v_vigente := a.vence is not null and a.vence >= public.hoy() and a.clases_restantes > 0;
  v_inicio := case when v_vigente then a.vence + 1 else public.hoy() end;
  v_fin := (v_inicio + interval '1 month' - interval '1 day')::date;
  update public.alumnos set
    vence = v_fin,
    clases_restantes = (case when v_vigente then a.clases_restantes else 0 end) + pl.clases,
    matricula_pagada = matricula_pagada or pg.matricula > 0,
    plan_id = pg.plan_id,
    activo = true
  where id = a.id;
  update public.pagos set periodo_inicio = v_inicio, periodo_fin = v_fin where id = pg.id;
end $$;
revoke all on function public._activar_mensualidad(uuid) from public, anon, authenticated;

create or replace function public.aprobar_pago(p_pago uuid) returns public.pagos
language plpgsql security definer set search_path = '' as $$
declare v public.pagos;
begin
  if not public.es_personal() then raise exception 'Solo el personal de la academia puede aprobar pagos.' using errcode = '42501'; end if;
  update public.pagos set estado = 'aprobado', revisado_por = auth.uid(), revisado_en = now()
  where id = p_pago and estado = 'revision' returning * into v;
  if v.id is null then raise exception 'Ese pago ya fue revisado.' using errcode = '22023'; end if;
  perform public._activar_mensualidad(v.id);
  select * into v from public.pagos where id = v.id;
  return v;
end $$;

create or replace function public.rechazar_pago(p_pago uuid, p_motivo text) returns public.pagos
language plpgsql security definer set search_path = '' as $$
declare v public.pagos;
begin
  if not public.es_personal() then raise exception 'Solo el personal de la academia puede rechazar pagos.' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_motivo, ''))) < 4 then raise exception 'Escribe el motivo del rechazo para la familia.' using errcode = '22023'; end if;
  update public.pagos set estado = 'rechazado', motivo_rechazo = left(trim(p_motivo), 300), revisado_por = auth.uid(), revisado_en = now()
  where id = p_pago and estado = 'revision' returning * into v;
  if v.id is null then raise exception 'Ese pago ya fue revisado.' using errcode = '22023'; end if;
  return v;
end $$;

create or replace function public.registrar_pago_presencial(p_alumno uuid, p_metodo text default 'efectivo', p_incluir_matricula boolean default null)
returns public.pagos
language plpgsql security definer set search_path = '' as $$
declare a public.alumnos; q jsonb; v public.pagos; v_mat numeric;
begin
  if not public.es_personal() then raise exception 'Solo el personal de la academia puede registrar pagos.' using errcode = '42501'; end if;
  if p_metodo not in ('efectivo', 'yape', 'plin', 'transferencia') then raise exception 'Método de pago no válido.' using errcode = '22023'; end if;
  select * into a from public.alumnos where id = p_alumno;
  if a.id is null then raise exception 'No encontramos a ese alumno.' using errcode = '22023'; end if;
  if exists (select 1 from public.pagos where alumno_id = a.id and estado = 'revision') then
    raise exception 'Este alumno tiene un pago en revisión. Apruébalo o recházalo primero.' using errcode = '22023';
  end if;
  q := public.cotizar_pago(a.id);
  v_mat := case when coalesce(p_incluir_matricula, (q ->> 'incluye_matricula')::boolean)
                then coalesce((select (valor ->> 'monto')::numeric from public.ajustes where clave = 'matricula'), 0) else 0 end;
  insert into public.pagos (alumno_id, apoderado_id, plan_id, mensualidad, matricula, monto, metodo, estado, presencial,
                            acepto_condiciones, revisado_por, revisado_en)
  values (a.id, a.apoderado_id, q ->> 'plan_id', (q ->> 'mensualidad')::numeric, v_mat,
          (q ->> 'mensualidad')::numeric + v_mat, p_metodo, 'aprobado', true, true, auth.uid(), now())
  returning * into v;
  perform public._activar_mensualidad(v.id);
  select * into v from public.pagos where id = v.id;
  return v;
end $$;

create or replace function public.registrar_asistencia(p_codigo text, p_sede text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.alumnos; v_valida boolean := true; v_motivo text := null; v_nombre text;
begin
  if not public.es_personal() then raise exception 'Solo el personal de la academia puede tomar asistencia.' using errcode = '42501'; end if;
  if not exists (select 1 from public.sedes where id = p_sede) then raise exception 'Elige la sede.' using errcode = '22023'; end if;
  p_codigo := upper(regexp_replace(coalesce(p_codigo, ''), '\s', '', 'g'));
  if p_codigo ~ '^[2-9A-HJ-NP-Z]{8}$' then p_codigo := 'FE-' || p_codigo; end if;
  select * into a from public.alumnos where codigo = p_codigo for update;
  if a.id is null then
    return jsonb_build_object('valida', false, 'motivo', 'Código no encontrado. Revisa el carnet.');
  end if;
  v_nombre := a.nombres || ' ' || a.apellidos;
  if not a.activo then v_valida := false; v_motivo := 'Alumno inactivo.';
  elsif a.vence is null or a.vence < public.hoy() then v_valida := false; v_motivo := 'Mensualidad vencida o sin pagar.';
  elsif a.clases_restantes <= 0 then v_valida := false; v_motivo := 'Ya usó todas sus clases del mes.';
  elsif exists (select 1 from public.asistencias where alumno_id = a.id and fecha = public.hoy() and valida) then
    return jsonb_build_object('valida', false, 'repetida', true, 'motivo', 'Ya registró asistencia hoy.',
      'alumno', v_nombre, 'clases_restantes', a.clases_restantes, 'vence', a.vence);
  end if;
  insert into public.asistencias (alumno_id, sede_id, registrado_por, valida, motivo)
  values (a.id, p_sede, auth.uid(), v_valida, v_motivo);
  if v_valida then
    update public.alumnos set clases_restantes = clases_restantes - 1 where id = a.id returning * into a;
  end if;
  return jsonb_build_object('valida', v_valida, 'motivo', v_motivo, 'alumno', v_nombre,
    'clases_restantes', a.clases_restantes, 'vence', a.vence);
end $$;

create or replace function public.registrar_venta(p_producto uuid, p_cantidad int, p_metodo text) returns public.ventas
language plpgsql security definer set search_path = '' as $$
declare pr public.productos; v public.ventas;
begin
  if not public.es_personal() then raise exception 'Solo el personal de la academia puede registrar ventas.' using errcode = '42501'; end if;
  if p_cantidad is null or p_cantidad < 1 or p_cantidad > 100 then raise exception 'La cantidad debe estar entre 1 y 100.' using errcode = '22023'; end if;
  if p_metodo not in ('efectivo', 'yape', 'plin', 'transferencia') then raise exception 'Método de pago no válido.' using errcode = '22023'; end if;
  select * into pr from public.productos where id = p_producto and activo for update;
  if pr.id is null then raise exception 'Producto no disponible.' using errcode = '22023'; end if;
  if pr.stock < p_cantidad then raise exception 'Solo quedan % unidades de %.', pr.stock, pr.nombre using errcode = '22023'; end if;
  update public.productos set stock = stock - p_cantidad where id = pr.id;
  insert into public.ventas (producto_id, cantidad, precio_unitario, total, metodo, registrado_por)
  values (pr.id, p_cantidad, pr.precio, pr.precio * p_cantidad, p_metodo, auth.uid())
  returning * into v;
  return v;
end $$;

create or replace function public.resumen_panel() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_mes date := date_trunc('month', public.hoy())::date;
begin
  if not public.es_personal() then raise exception 'Solo el personal de la academia puede ver el resumen.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'al_dia', (select count(*) from public.alumnos where public.estado_alumno(activo, vence, clases_restantes) = 'al_dia'),
    'por_vencer', (select count(*) from public.alumnos where public.estado_alumno(activo, vence, clases_restantes) = 'por_vencer'),
    'sin_mensualidad', (select count(*) from public.alumnos where public.estado_alumno(activo, vence, clases_restantes) = 'sin_mensualidad'),
    'pagos_por_revisar', (select count(*) from public.pagos where estado = 'revision'),
    'ingresos_mensualidades', (select coalesce(sum(monto), 0) from public.pagos where estado = 'aprobado'
                                 and (revisado_en at time zone 'America/Lima')::date >= v_mes),
    'ingresos_ventas', (select coalesce(sum(total), 0) from public.ventas where (creado_en at time zone 'America/Lima')::date >= v_mes),
    'asistencias_hoy', (select count(*) from public.asistencias where fecha = public.hoy() and valida),
    'clases_prueba_nuevas', (select count(*) from public.clases_prueba where estado = 'nueva')
  );
end $$;

-- Permisos de ejecución
revoke execute on all functions in schema public from public, anon;
grant execute on function public.hoy(), public.es_personal(), public.es_admin(),
  public.crear_clase_prueba(text, int, text, text, text, text, date, text) to anon, authenticated;
grant execute on function public.estado_alumno(boolean, date, int),
  public.edad_en(date, date), public.plan_por_edad(int), public.registrar_alumno(text, text, date, text, text, text, text),
  public.cotizar_pago(uuid), public.enviar_pago(uuid, text, text, boolean), public.aprobar_pago(uuid),
  public.rechazar_pago(uuid, text), public.registrar_pago_presencial(uuid, text, boolean),
  public.registrar_asistencia(text, text), public.registrar_venta(uuid, int, text), public.resumen_panel()
  to authenticated;

-- ───────────────────────── almacenamiento privado ─────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capturas', 'capturas', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public)
values ('respaldos', 'respaldos', false)
on conflict (id) do update set public = false;

drop policy if exists capturas_subir on storage.objects;
create policy capturas_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'capturas' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists capturas_leer on storage.objects;
create policy capturas_leer on storage.objects for select to authenticated
  using (bucket_id = 'capturas' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.es_personal()));
