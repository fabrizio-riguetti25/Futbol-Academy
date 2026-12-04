// Copia de seguridad semanal: exporta las tablas a JSON en el bucket privado "respaldos".
// Programada con pg_cron (ver supabase/cron.sql). Conserva las últimas 12 copias.
// Secretos: CRON_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2";
import { autorizado, fechaLima, json } from "../_compartido/autorizar.ts";

const TABLAS = ["perfiles", "sedes", "planes", "ajustes", "alumnos", "pagos", "asistencias", "clases_prueba", "productos", "ventas"];
const CONSERVAR = 12;

Deno.serve(async (req) => {
  if (!autorizado(req)) return json({ error: "No autorizado" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const copia: Record<string, unknown[]> = {};
  for (const tabla of TABLAS) {
    const filas: unknown[] = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await sb.from(tabla).select("*").range(desde, desde + 999);
      if (error) return json({ error: `${tabla}: ${error.message}` }, 500);
      filas.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    copia[tabla] = filas;
  }

  const nombre = `respaldo-${fechaLima()}.json`;
  const cuerpo = JSON.stringify({ creado_en: new Date().toISOString(), tablas: copia });
  const { error: errSubida } = await sb.storage
    .from("respaldos")
    .upload(nombre, new Blob([cuerpo], { type: "application/json" }), { upsert: true });
  if (errSubida) return json({ error: errSubida.message }, 500);

  // Rotación: borrar copias antiguas
  const { data: lista } = await sb.storage.from("respaldos").list("", { sortBy: { column: "name", order: "desc" } });
  const antiguas = (lista ?? []).filter((o) => o.name.startsWith("respaldo-")).slice(CONSERVAR).map((o) => o.name);
  if (antiguas.length) await sb.storage.from("respaldos").remove(antiguas);

  return json({ archivo: nombre, filas: Object.fromEntries(TABLAS.map((t) => [t, copia[t].length])), eliminadas: antiguas.length });
});
