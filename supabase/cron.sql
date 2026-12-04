-- Programación automática (ejecutar UNA vez en Supabase → SQL Editor, después de desplegar las funciones).
-- Requiere las extensiones pg_cron y pg_net (Database → Extensions).
-- Reemplaza TU-PROYECTO y TU_CRON_SECRET (el mismo valor que guardaste con `supabase secrets set CRON_SECRET=...`).

select vault.create_secret('https://TU-PROYECTO.supabase.co', 'url_proyecto');
select vault.create_secret('TU_CRON_SECRET', 'cron_secret');

-- Recordatorio de clase de prueba: todos los días a las 9:00 a. m. de Arequipa (14:00 UTC)
select cron.schedule('recordatorio-prueba', '0 14 * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'url_proyecto') || '/functions/v1/recordatorio-prueba',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 30000
  );
$$);

-- Respaldo semanal: domingos a las 3:00 a. m. de Arequipa (08:00 UTC)
select cron.schedule('respaldo-semanal', '0 8 * * 0', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'url_proyecto') || '/functions/v1/respaldo-semanal',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);
