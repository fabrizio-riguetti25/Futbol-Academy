-- Fútbol Élite AQP · aplicación móvil
-- Beneficios para socios, bandeja de notificaciones, celulares que reciben avisos,
-- avisos del equipo y recordatorios automáticos. Ejecutar después del esquema principal.

-- ───────────────────────── datos del socio ─────────────────────────

alter table public.alumnos add column if not exists dni text
  check (dni is null or dni ~ '^[0-9]{8}$');

-- La vista se vuelve a crear para que incluya la columna nueva.
drop view if exists public.v_alumnos;
create view public.v_alumnos with (security_invoker = on) as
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
grant select on public.v_alumnos to authenticated;
revoke all on public.v_alumnos from anon;

-- ───────────────────────── tablas nuevas ─────────────────────────

create table if not exists public.beneficios (
  id uuid primary key default gen_random_uuid(),
  empresa text not null check (char_length(empresa) between 2 and 80),
  descuento text not null check (char_length(descuento) between 1 and 20),   -- "30%", "2x1"
  detalle text not null default '' check (char_length(detalle) <= 200),
  condiciones text not null default '' check (char_length(condiciones) <= 300),
  direccion text not null default '' check (char_length(direccion) <= 160),
  activo boolean not null default true,
  orden int not null default 0,
  creado_en timestamptz not null default now()
);

-- Bandeja de cada usuario. Cada fila es un aviso; el envío al celular lo hace la función
-- enviar-notificaciones. `clave` evita repetir el mismo recordatorio.
create table if not exists public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null check (tipo in ('entreno', 'clases', 'vencimiento', 'pago', 'beneficio', 'aviso')),
  titulo text not null check (char_length(titulo) between 1 and 80),
  cuerpo text not null check (char_length(cuerpo) between 1 and 300),
  datos jsonb not null default '{}'::jsonb,
  clave text,
  leida boolean not null default false,
  enviada boolean not null default false,
  intentos int not null default 0,
  creado_en timestamptz not null default now()
);
create unique index if not exists notificaciones_clave on public.notificaciones (usuario_id, clave) where clave is not null;
create index if not exists notificaciones_usuario_idx on public.notificaciones (usuario_id, creado_en desc);
create index if not exists notificaciones_pendientes on public.notificaciones (creado_en) where not enviada;

-- Celulares que reciben notificaciones (token de Expo Push)
create table if not exists public.dispositivos (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  plataforma text not null check (plataforma in ('ios', 'android')),
  actualizado_en timestamptz not null default now()
);
create index if not exists dispositivos_usuario_idx on public.dispositivos (usuario_id);

-- Historial de avisos que manda el equipo
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 3 and 80),
  cuerpo text not null check (char_length(cuerpo) between 3 and 300),
  sede_id text references public.sedes (id),
  plan_id text references public.planes (id),
  destinatarios int not null default 0,
  enviado_por uuid references public.perfiles (id),
  creado_en timestamptz not null default now()
);

-- ───────────────────────── RLS y permisos ─────────────────────────

alter table public.beneficios enable row level security;
alter table public.notificaciones enable row level security;
alter table public.dispositivos enable row level security;
alter table public.avisos enable row level security;

drop policy if exists beneficios_leer on public.beneficios;
create policy beneficios_leer on public.beneficios for select to authenticated using (activo or public.es_personal());
drop policy if exists beneficios_ins on public.beneficios;
create policy beneficios_ins on public.beneficios for insert to authenticated with check (public.es_admin());
drop policy if exists beneficios_upd on public.beneficios;
create policy beneficios_upd on public.beneficios for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists beneficios_del on public.beneficios;
create policy beneficios_del on public.beneficios for delete to authenticated using (public.es_admin());

drop policy if exists notificaciones_leer on public.notificaciones;
create policy notificaciones_leer on public.notificaciones for select to authenticated
  using (usuario_id = (select auth.uid()));
drop policy if exists notificaciones_marcar on public.notificaciones;
create policy notificaciones_marcar on public.notificaciones for update to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

drop policy if exists avisos_leer on public.avisos;
create policy avisos_leer on public.avisos for select to authenticated using (public.es_personal());

-- dispositivos: sin políticas; solo se usa a través de funciones.
grant select, insert, update, delete on public.beneficios to authenticated;
grant select on public.notificaciones, public.avisos to authenticated;
grant update (leida) on public.notificaciones to authenticated;
revoke all on public.beneficios, public.notificaciones, public.dispositivos, public.avisos from anon;
revoke all on public.dispositivos from authenticated;
grant all on public.beneficios, public.notificaciones, public.dispositivos, public.avisos to service_role;

-- ───────────────────────── funciones ─────────────────────────

-- Interna: deja un aviso en la bandeja (sin repetir si la clave ya existe). Devuelve si lo agregó.
drop function if exists public._notificar(uuid, text, text, text, jsonb, text);
create or replace function public._notificar(
  p_usuario uuid, p_tipo text, p_titulo text, p_cuerpo text, p_datos jsonb default '{}'::jsonb, p_clave text default null
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if p_usuario is null then return false; end if;
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, datos, clave)
  values (p_usuario, p_tipo, left(p_titulo, 80), left(p_cuerpo, 300), coalesce(p_datos, '{}'::jsonb), p_clave)
  on conflict (usuario_id, clave) where clave is not null do nothing;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

-- El celular se registra al iniciar sesión y aceptar las notificaciones.
create or replace function public.registrar_dispositivo(p_token text, p_plataforma text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión para continuar.' using errcode = '42501'; end if;
  if p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' then raise exception 'Token no válido.' using errcode = '22023'; end if;
  if p_plataforma not in ('ios', 'android') then raise exception 'Plataforma no válida.' using errcode = '22023'; end if;
  insert into public.dispositivos (token, usuario_id, plataforma, actualizado_en)
  values (p_token, auth.uid(), p_plataforma, now())
  on conflict (token) do update set usuario_id = excluded.usuario_id, plataforma = excluded.plataforma, actualizado_en = now();
end $$;

-- Al cerrar sesión, ese celular deja de recibir los avisos de la cuenta.
create or replace function public.quitar_dispositivo(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.dispositivos where token = p_token and usuario_id = auth.uid();
$$;

-- El padre corrige el DNI de su hijo (el resto de datos lo cambia la academia).
create or replace function public.actualizar_dni_alumno(p_alumno uuid, p_dni text) returns public.alumnos
language plpgsql security definer set search_path = '' as $$
declare v public.alumnos;
begin
  p_dni := nullif(regexp_replace(coalesce(p_dni, ''), '\D', '', 'g'), '');
  if p_dni is not null and p_dni !~ '^[0-9]{8}$' then raise exception 'El DNI debe tener 8 dígitos.' using errcode = '22023'; end if;
  update public.alumnos set dni = p_dni
  where id = p_alumno and (apoderado_id = auth.uid() or public.es_personal())
  returning * into v;
  if v.id is null then raise exception 'No encontramos a ese alumno en tu cuenta.' using errcode = '42501'; end if;
  return v;
end $$;

-- Aviso del equipo a todas las familias, a una sede o a una categoría.
create or replace function public.enviar_aviso(p_titulo text, p_cuerpo text, p_sede text default null, p_plan text default null)
returns int
language plpgsql security definer set search_path = '' as $$
declare v_aviso uuid; v_n int := 0; r record;
begin
  if not public.es_personal() then raise exception 'Solo el equipo de la academia puede mandar avisos.' using errcode = '42501'; end if;
  p_titulo := trim(coalesce(p_titulo, '')); p_cuerpo := trim(coalesce(p_cuerpo, ''));
  if char_length(p_titulo) < 3 then raise exception 'Escribe un título de al menos 3 letras.' using errcode = '22023'; end if;
  if char_length(p_titulo) > 80 then raise exception 'El título puede tener hasta 80 letras.' using errcode = '22023'; end if;
  if char_length(p_cuerpo) < 3 then raise exception 'Escribe el mensaje.' using errcode = '22023'; end if;
  if char_length(p_cuerpo) > 300 then raise exception 'El mensaje puede tener hasta 300 letras.' using errcode = '22023'; end if;
  p_sede := nullif(p_sede, ''); p_plan := nullif(p_plan, '');
  if p_sede is not null and not exists (select 1 from public.sedes where id = p_sede) then raise exception 'Elige una sede válida.' using errcode = '22023'; end if;
  if p_plan is not null and not exists (select 1 from public.planes where id = p_plan) then raise exception 'Elige una categoría válida.' using errcode = '22023'; end if;

  insert into public.avisos (titulo, cuerpo, sede_id, plan_id, enviado_por)
  values (p_titulo, p_cuerpo, p_sede, p_plan, auth.uid()) returning id into v_aviso;

  for r in
    select distinct a.apoderado_id from public.alumnos a
    where a.activo and a.apoderado_id is not null
      and (p_sede is null or a.sede_id = p_sede)
      and (p_plan is null or a.plan_id = p_plan)
  loop
    perform public._notificar(r.apoderado_id, 'aviso', p_titulo, p_cuerpo,
      jsonb_build_object('aviso_id', v_aviso), 'aviso-' || v_aviso);
    v_n := v_n + 1;
  end loop;
  update public.avisos set destinatarios = v_n where id = v_aviso;
  return v_n;
end $$;

-- Recordatorios del día: "hoy entrenas", "vence en 7 días" y "vence hoy".
-- Lo ejecuta pg_cron cada mañana (ver supabase/cron.sql). La clave evita duplicados.
create or replace function public.generar_recordatorios() returns int
language plpgsql security definer set search_path = '' as $$
declare v_hoy date := public.hoy(); v_dia int := extract(isodow from public.hoy())::int; v_n int := 0; v_ok boolean; r record;
begin
  -- Hoy entrenas
  for r in
    select a.id, a.apoderado_id, a.nombres, s.nombre as sede, min(h ->> 'inicio') as inicio
    from public.alumnos a
    join public.sedes s on s.id = a.sede_id
    cross join lateral jsonb_array_elements(s.horarios) h
    where a.activo and a.apoderado_id is not null and a.vence >= v_hoy and a.clases_restantes > 0
      and h ->> 'plan_id' = a.plan_id and (h -> 'dias') @> to_jsonb(v_dia)
    group by a.id, a.apoderado_id, a.nombres, s.nombre
  loop
    if public._notificar(r.apoderado_id, 'entreno', 'Hoy entrena ' || r.nombres,
      'Te esperamos a las ' || to_char(r.inicio::time, 'FMHH12:MI') || case when r.inicio::time < '12:00' then ' a. m.' else ' p. m.' end
        || ' en la sede ' || r.sede || '. No olvides el carnet.',
      jsonb_build_object('alumno_id', r.id), 'entreno-' || v_hoy || '-' || r.id) then
      v_n := v_n + 1;
    end if;
  end loop;

  -- Vence en 7 días / vence hoy
  for r in
    select a.id, a.apoderado_id, a.nombres, a.vence from public.alumnos a
    where a.activo and a.apoderado_id is not null and a.vence in (v_hoy + 7, v_hoy)
  loop
    if r.vence = v_hoy then
      v_ok := public._notificar(r.apoderado_id, 'vencimiento', 'Hoy vence la mensualidad',
        'La mensualidad de ' || r.nombres || ' vence hoy. Paga desde la app para que siga entrenando.',
        jsonb_build_object('alumno_id', r.id), 'vence0-' || r.vence || '-' || r.id);
    else
      v_ok := public._notificar(r.apoderado_id, 'vencimiento', 'Tu mensualidad vence en 7 días',
        'La mensualidad de ' || r.nombres || ' vence el ' || to_char(r.vence, 'DD/MM') || '. Renueva a tiempo desde la app.',
        jsonb_build_object('alumno_id', r.id), 'vence7-' || r.vence || '-' || r.id);
    end if;
    if v_ok then v_n := v_n + 1; end if;
  end loop;
  return v_n;
end $$;

-- ───────────────────────── avisos automáticos ─────────────────────────

-- Quedan 3 clases / queda 1 clase: al momento de marcar la asistencia.
create or replace function public.tg_alumnos_clases() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.apoderado_id is not null and new.clases_restantes < old.clases_restantes and new.clases_restantes in (3, 1) then
    perform public._notificar(new.apoderado_id, 'clases',
      case when new.clases_restantes = 3 then 'Quedan 3 clases' else 'Queda 1 clase' end,
      case when new.clases_restantes = 3
        then 'A ' || new.nombres || ' le quedan 3 clases este mes. Renueva a tiempo desde la app.'
        else 'La próxima es la última clase de ' || new.nombres || '. Renueva desde la app para no perder su lugar.' end,
      jsonb_build_object('alumno_id', new.id),
      'clases' || new.clases_restantes || '-' || coalesce(new.vence::text, '') || '-' || new.id);
  end if;
  return new;
end $$;
drop trigger if exists alumnos_aviso_clases on public.alumnos;
create trigger alumnos_aviso_clases after update of clases_restantes on public.alumnos
  for each row execute function public.tg_alumnos_clases();

-- Pago aprobado o rechazado. Diferido: se ejecuta al confirmar, cuando las clases ya se cargaron.
create or replace function public.tg_pagos_aviso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.alumnos;
begin
  if new.apoderado_id is null then return null; end if;
  if tg_op = 'UPDATE' and new.estado is not distinct from old.estado then return null; end if;
  select * into a from public.alumnos where id = new.alumno_id;
  if new.estado = 'aprobado' then
    perform public._notificar(new.apoderado_id, 'pago', 'Recibimos tu pago',
      'Pago de S/ ' || to_char(new.monto, 'FM999990.00') || ' aprobado. ' || a.nombres || ' tiene ' || a.clases_restantes
        || ' clases hasta el ' || coalesce(to_char(a.vence, 'DD/MM'), '—') || '.',
      jsonb_build_object('pago_id', new.id, 'alumno_id', a.id), 'pago-ok-' || new.id);
  elsif new.estado = 'rechazado' then
    perform public._notificar(new.apoderado_id, 'pago', 'Revisa tu pago',
      'No pudimos aprobar el pago de ' || a.nombres || ': ' || coalesce(new.motivo_rechazo, 'escríbenos por WhatsApp') || '.',
      jsonb_build_object('pago_id', new.id, 'alumno_id', a.id), 'pago-no-' || new.id);
  end if;
  return null;
end $$;
drop trigger if exists pagos_aviso on public.pagos;
create constraint trigger pagos_aviso after insert or update on public.pagos
  deferrable initially deferred
  for each row execute function public.tg_pagos_aviso();

-- Nuevo beneficio: aviso a todas las familias con algún alumno activo.
create or replace function public.tg_beneficios_aviso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if not new.activo or (tg_op = 'UPDATE' and old.activo) then return null; end if;
  for r in select distinct apoderado_id from public.alumnos where activo and apoderado_id is not null loop
    perform public._notificar(r.apoderado_id, 'beneficio', 'Nuevo beneficio para socios',
      new.descuento || ' en ' || new.empresa || case when new.detalle <> '' then ' · ' || new.detalle else '' end
        || '. Muestra tu carnet activo.',
      jsonb_build_object('beneficio_id', new.id), 'beneficio-' || new.id);
  end loop;
  return null;
end $$;
drop trigger if exists beneficios_aviso on public.beneficios;
create trigger beneficios_aviso after insert or update of activo on public.beneficios
  for each row execute function public.tg_beneficios_aviso();

-- Asistencias del mes de cada alumno (para el carnet).
create or replace function public.asistencias_del_mes(p_alumno uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.asistencias s
  join public.alumnos a on a.id = s.alumno_id
  where s.alumno_id = p_alumno and s.valida
    and s.fecha >= date_trunc('month', public.hoy())::date
    and (a.apoderado_id = auth.uid() or public.es_personal())
$$;

-- ───────────────────────── permisos de ejecución ─────────────────────────

revoke execute on function public._notificar(uuid, text, text, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.generar_recordatorios() from public, anon, authenticated;
revoke execute on function public.tg_alumnos_clases(), public.tg_pagos_aviso(), public.tg_beneficios_aviso()
  from public, anon, authenticated;
revoke execute on function public.registrar_dispositivo(text, text), public.quitar_dispositivo(text),
  public.actualizar_dni_alumno(uuid, text), public.enviar_aviso(text, text, text, text),
  public.asistencias_del_mes(uuid) from public, anon;
grant execute on function public.registrar_dispositivo(text, text), public.quitar_dispositivo(text),
  public.actualizar_dni_alumno(uuid, text), public.enviar_aviso(text, text, text, text),
  public.asistencias_del_mes(uuid) to authenticated;
grant execute on function public.generar_recordatorios() to service_role;
