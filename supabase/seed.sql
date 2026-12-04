-- Datos iniciales de Fútbol Élite AQP.
-- "referencial": true = dato no confirmado por la academia; se edita desde el panel (pestaña Precios).
-- Días ISO: 1 lunes … 7 domingo.

insert into public.sedes (id, nombre, cancha, direccion, distrito, lat, lng, maps_url, horarios, orden) values
('yanahuara', 'Yanahuara', 'Arena Green', 'Puente Bajo Grau', 'Yanahuara', -16.3949, -71.5418,
 'https://www.google.com/maps/search/?api=1&query=Arena+Green+Puente+Bajo+Grau+Arequipa',
 '[
   {"plan_id":"menores-4-8","dias":[2,4],"inicio":"16:00","fin":"17:00","referencial":true},
   {"plan_id":"menores-9-12","dias":[2,4],"inicio":"17:00","fin":"18:00","referencial":true},
   {"plan_id":"libre-varones","dias":[1,3],"inicio":"19:00","fin":"20:00","referencial":false}
 ]'::jsonb, 1),
('bustamante', 'José Luis Bustamante y Rivero', 'Mi Barrunto', 'Av. Dolores', 'José Luis Bustamante y Rivero', -16.4228, -71.5203,
 'https://www.google.com/maps/search/?api=1&query=Mi+Barrunto+Avenida+Dolores+Arequipa',
 '[
   {"plan_id":"menores-4-8","dias":[1,3],"inicio":"16:00","fin":"17:00","referencial":true},
   {"plan_id":"menores-9-12","dias":[1,3],"inicio":"17:00","fin":"18:00","referencial":true},
   {"plan_id":"arqueros","dias":[2,4,5],"inicio":"17:00","fin":"18:00","referencial":true},
   {"plan_id":"libre-varones","dias":[2,4],"inicio":"19:00","fin":"20:00","referencial":false},
   {"plan_id":"libre-varones","dias":[2,4],"inicio":"20:00","fin":"21:00","referencial":false}
 ]'::jsonb, 2),
('cerro-colorado', 'Cerro Colorado', 'El Clásico', 'Av. Metropolitana', 'Cerro Colorado', -16.3765, -71.5585,
 'https://www.google.com/maps/search/?api=1&query=El+Clasico+Avenida+Metropolitana+Cerro+Colorado+Arequipa',
 '[
   {"plan_id":"libre-varones","dias":[2,4],"inicio":"19:00","fin":"20:00","referencial":false}
 ]'::jsonb, 3)
on conflict (id) do nothing;

insert into public.planes (id, nombre, descripcion, edad_min, edad_max, especialidad, clases, precio, referencial, orden) values
('menores-4-8', 'Menores 4 a 8 años', 'Coordinación, primer contacto con el balón y juego en equipo.', 4, 8, false, 8, 120, true, 1),
('menores-9-12', 'Menores 9 a 12 años', 'Técnica, táctica básica y partidos formativos.', 9, 12, false, 8, 120, true, 2),
('arqueros', 'Arqueros 8 a 16 años', 'Entrenamiento específico de arqueros: blocaje, caídas, salidas y juego con los pies.', 8, 16, true, 12, 150, true, 3),
('libre-varones', 'Categoría libre varones', 'Para mayores de 18. Después del trabajo, el partido recién comienza.', 18, 70, false, 8, 150, false, 4)
on conflict (id) do nothing;

insert into public.ajustes (clave, valor) values
('matricula', '{"monto": 50, "referencial": true}'),
('pago', '{"titular": "Fútbol Élite AQP (referencial)", "yape": "963 479 228", "plin": "963 479 228", "banco": "Cuenta por confirmar", "qr_url": null, "referencial": true}'),
('empresa', '{"razon_social": "Por confirmar (referencial)", "ruc": "Por confirmar (referencial)", "referencial": true}')
on conflict (clave) do nothing;
