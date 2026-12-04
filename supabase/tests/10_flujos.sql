\set ON_ERROR_STOP 0
\pset pager off
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','padre@x.pe','{"nombres":"Ana","apellidos":"Quispe","celular":"963111222"}'),
 ('22222222-2222-4222-8222-222222222222','otro@x.pe','{"nombres":"Luis"}'),
 ('33333333-3333-4333-8333-333333333333','staff@x.pe','{"nombres":"Coach"}');
update public.perfiles set rol='admin' where id='33333333-3333-4333-8333-333333333333';
select id, nombres, celular, rol from public.perfiles order by nombres;

\echo '--- anon: catálogo y clase de prueba'
set role anon;
select count(*) as sedes from public.sedes; select count(*) as planes from public.planes;
select public.crear_clase_prueba('Mateo', 7, '963 555 444', 'bustamante', 'menores-4-8', 'Lun y mié 4:00 p. m.', public.hoy()+2, 'a@b.pe') is not null as prueba_ok;
select public.crear_clase_prueba('Mateo', 7, '863555444', 'bustamante');
select count(*) as anon_lee_pruebas from public.clases_prueba;
select count(*) as anon_lee_alumnos from public.alumnos;
reset role;

\echo '--- padre registra hijo'
set role authenticated; set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select nombres, plan_id, codigo ~ '^FE-[2-9A-HJ-NP-Z]{8}$' as codigo_ok from public.registrar_alumno('Mateo','Quispe', (public.hoy() - interval '7 years 2 months')::date, 'bustamante');
select public.registrar_alumno('Bebé','Quispe', (public.hoy() - interval '2 years')::date, 'bustamante');
select public.registrar_alumno('Teen','Quispe', (public.hoy() - interval '14 years')::date, 'bustamante');
select nombres, plan_id from public.registrar_alumno('Teen','Quispe', (public.hoy() - interval '14 years')::date, 'bustamante','arqueros');
select public.registrar_alumno('Arq','Quispe', (public.hoy() - interval '14 years')::date, 'yanahuara','arqueros');
select nombres, estado, edad, plan_nombre, apoderado, celular_contacto from public.v_alumnos order by nombres;
select public.cotizar_pago((select id from public.alumnos where nombres='Mateo'));
update public.perfiles set rol='admin' where id = auth.uid();
update public.perfiles set celular='963000111' where id = auth.uid(); select celular from public.perfiles where id=auth.uid();
insert into public.alumnos (nombres,apellidos,fecha_nacimiento,sede_id,plan_id,codigo) values ('x','yy','2018-01-01','bustamante','menores-4-8','FE-X');
update public.alumnos set clases_restantes = 99;
-- pago sin captura / con captura
select public.enviar_pago((select id from public.alumnos where nombres='Mateo'), 'yape', '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', true);
reset role;
insert into storage.objects (bucket_id, name) values ('capturas','11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg');
set role authenticated; set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select public.enviar_pago((select id from public.alumnos where nombres='Mateo'), 'yape', '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', false);
select monto, matricula, estado from public.enviar_pago((select id from public.alumnos where nombres='Mateo'), 'yape', '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', true);
select public.enviar_pago((select id from public.alumnos where nombres='Mateo'), 'yape', '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg', true);
select public.aprobar_pago((select id from public.pagos limit 1));
select public.resumen_panel();

\echo '--- otro padre no ve nada'
set request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select count(*) as otro_ve_alumnos from public.v_alumnos; select count(*) as otro_ve_pagos from public.pagos;
select public.cotizar_pago((select id from public.alumnos limit 1));

\echo '--- personal'
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select public.resumen_panel();
select estado, monto from public.aprobar_pago((select id from public.pagos where estado='revision' limit 1));
select public.aprobar_pago((select id from public.pagos limit 1));
select nombres, estado, clases_restantes, vence - public.hoy() as dias, matricula_pagada from public.v_alumnos where nombres='Mateo';
select public.registrar_asistencia((select codigo from public.alumnos where nombres='Mateo'), 'bustamante');
select public.registrar_asistencia((select lower(substr(codigo,4)) from public.alumnos where nombres='Mateo'), 'bustamante');
select public.registrar_asistencia('FE-ZZZZZZZZ', 'bustamante');
select public.registrar_asistencia((select codigo from public.alumnos where nombres='Teen'), 'bustamante');
select monto, matricula, metodo, estado from public.registrar_pago_presencial((select id from public.alumnos where nombres='Teen'));
select nombres, clases_restantes, matricula_pagada, estado from public.v_alumnos where nombres='Teen';
select nombres, plan_id, apoderado_id is null as manual from public.registrar_alumno('Pedro','Mamani', (public.hoy() - interval '30 years')::date, 'cerro-colorado', null, 'Pedro Mamani', '987654321');
insert into public.productos (nombre, precio, stock) values ('Camiseta', 60, 3) ;
select total from public.registrar_venta((select id from public.productos limit 1), 2, 'efectivo');
select public.registrar_venta((select id from public.productos limit 1), 2, 'efectivo');
update public.planes set precio = 130 where id = 'menores-4-8';
select public.resumen_panel();
select count(*) as staff_ve_pruebas from public.clases_prueba;
update public.clases_prueba set estado='contactada'; 
update public.clases_prueba set celular='900000000';

\echo '--- rol personal no edita precios'
reset role; update public.perfiles set rol='personal' where id='33333333-3333-4333-8333-333333333333';
set role authenticated; set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
update public.planes set precio = 1 where id = 'menores-4-8'; select precio from public.planes where id='menores-4-8';
select public.rechazar_pago((select id from public.pagos limit 1), 'no');
reset role;
