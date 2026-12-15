-- Pruebas de la app móvil: sobre una base limpia con 00_stub_local, el esquema, el seed y la migración de la app.
\set ON_ERROR_STOP 0
\pset pager off
insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-0000-4000-8000-000000000001','mama@x.pe','{"nombres":"Rosa"}'),
 ('aaaaaaaa-0000-4000-8000-000000000002','papa@x.pe','{"nombres":"Pedro"}'),
 ('aaaaaaaa-0000-4000-8000-000000000003','coach@x.pe','{"nombres":"Coach"}')
on conflict do nothing;
update public.perfiles set rol='personal' where id='aaaaaaaa-0000-4000-8000-000000000003';

-- Alumnos: hijo de Rosa entrena lunes y miércoles en Bustamante (menores-4-8)
insert into public.alumnos (apoderado_id, nombres, apellidos, fecha_nacimiento, sede_id, plan_id, clases_restantes, vence)
values ('aaaaaaaa-0000-4000-8000-000000000001','Mateo','Quispe',(public.hoy()-interval '7 years')::date,'bustamante','menores-4-8',4, public.hoy()+7),
       ('aaaaaaaa-0000-4000-8000-000000000002','Lucas','Mamani',(public.hoy()-interval '10 years')::date,'yanahuara','menores-9-12',8, public.hoy());

\echo '--- dispositivo: token válido, inválido, y nadie lee la tabla'
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';
select public.registrar_dispositivo('ExponentPushToken[abc123]', 'android');
select public.registrar_dispositivo('cualquier cosa', 'android');
select count(*) from public.dispositivos;
\echo '--- padre edita DNI de su hijo (ok), DNI malo (error), hijo ajeno (error)'
select dni from public.actualizar_dni_alumno((select id from public.alumnos where nombres='Mateo'), '7654 3210');
select public.actualizar_dni_alumno((select id from public.alumnos where nombres='Mateo'), '123');
reset role;
select id as lucas from public.alumnos where nombres='Lucas' \gset
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';
select public.actualizar_dni_alumno(:'lucas', '11112222');
\echo '--- padre no puede mandar avisos ni crear beneficios ni generar recordatorios'
select public.enviar_aviso('Hola','Prueba');
insert into public.beneficios (empresa, descuento) values ('Hack','99%');
select public.generar_recordatorios();
reset role;

\echo '--- asistencia baja de 4 a 3: aviso "Quedan 3 clases"'
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';
select (public.registrar_asistencia((select codigo from public.alumnos where nombres='Mateo'), 'bustamante'))->>'clases_restantes' as quedan;
select public.asistencias_del_mes((select id from public.alumnos where nombres='Mateo')) as asist_mes;
\echo '--- staff manda aviso a toda la sede Yanahuara (solo Pedro) y a todos (2)'
select public.enviar_aviso('Lluvia', 'Hoy no hay entrenamiento por lluvia.', 'yanahuara') as a_yanahuara;
select public.enviar_aviso('Feliz Navidad', 'La academia les desea felices fiestas.') as a_todos;
select public.enviar_aviso('x', 'y');
reset role;

\echo '--- admin crea beneficio: aviso a las 2 familias'
reset request.jwt.claim.sub;
update public.perfiles set rol='admin' where id='aaaaaaaa-0000-4000-8000-000000000003';
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';
insert into public.beneficios (empresa, descuento, detalle) values ('Tienda deportiva', '30%', 'zapatillas y ropa');
reset role;

\echo '--- recordatorios del día (cron): vence en 7 días (Mateo), vence hoy (Lucas), y entreno si hoy toca; segunda vez no duplica'
set role service_role;
select public.generar_recordatorios() as generados;
select public.generar_recordatorios() as generados_otra_vez;
reset role;

\echo '--- pago presencial aprobado: aviso con clases ya cargadas'
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';
select estado from public.registrar_pago_presencial(:'lucas', 'efectivo');
reset role;

\echo '--- bandeja de Rosa (solo lo suyo)'
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';
select tipo, titulo, cuerpo from public.notificaciones order by creado_en, titulo;
update public.notificaciones set leida = true where tipo = 'aviso';
update public.notificaciones set titulo = 'hack';
select count(*) filter (where leida) as leidas from public.notificaciones;
select dni from public.v_alumnos;
reset role;
\echo '--- bandeja de Pedro'
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000002';
select tipo, titulo, cuerpo from public.notificaciones order by creado_en, titulo;
reset role;
\echo '--- anon no ve nada'
set role anon;
select count(*) from public.beneficios;
select count(*) from public.notificaciones;
reset role;
