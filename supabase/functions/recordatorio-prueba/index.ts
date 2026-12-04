// Envía un correo recordatorio a quienes tienen su clase de prueba MAÑANA.
// Programada a diario con pg_cron (ver supabase/cron.sql).
// Secretos: CRON_SECRET, RESEND_API_KEY, CORREO_REMITENTE (p. ej. "Fútbol Élite AQP <hola@tudominio.pe>"), SITIO_URL.
import { createClient } from "npm:@supabase/supabase-js@2";
import { autorizado, fechaLima, json } from "../_compartido/autorizar.ts";

const escapar = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

Deno.serve(async (req) => {
  if (!autorizado(req)) return json({ error: "No autorizado" }, 401);

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const remitente = Deno.env.get("CORREO_REMITENTE");
  if (!resendKey || !remitente) return json({ error: "Faltan RESEND_API_KEY o CORREO_REMITENTE" }, 500);
  const sitio = Deno.env.get("SITIO_URL") ?? "https://futboleliteaqp.netlify.app";

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const manana = fechaLima(1);
  const { data: pendientes, error } = await sb
    .from("clases_prueba")
    .select("id, nombre, correo, turno, fecha, sedes(nombre, cancha, direccion, maps_url)")
    .eq("fecha", manana)
    .eq("recordatorio_enviado", false)
    .not("correo", "is", null)
    .in("estado", ["nueva", "contactada"])
    .limit(200);
  if (error) return json({ error: error.message }, 500);

  let enviados = 0;
  const fallidos: string[] = [];
  for (const p of pendientes ?? []) {
    // deno-lint-ignore no-explicit-any
    const sede = (p as any).sedes ?? {};
    const nombre = escapar(p.nombre);
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#0b1e44">
        <div style="background:#163a75;color:#fff;padding:20px 24px;border-bottom:6px solid #d4243a">
          <strong style="font-size:20px">Fútbol Élite AQP</strong>
        </div>
        <div style="padding:24px">
          <p style="font-size:18px"><strong>¡Mañana es la clase de prueba de ${nombre}!</strong></p>
          <p><strong>Horario:</strong> ${escapar(p.turno)}<br>
             <strong>Sede:</strong> ${escapar(sede.nombre ?? "")} – ${escapar(sede.cancha ?? "")}<br>
             ${escapar(sede.direccion ?? "")}</p>
          ${sede.maps_url ? `<p><a href="${escapar(sede.maps_url)}" style="color:#163a75">Cómo llegar</a></p>` : ""}
          <p>Lleva ropa deportiva, zapatillas o chimpunes, agua y muchas ganas. Llega 10 minutos antes.</p>
          <p style="color:#5a6b85;font-size:13px">Si no puedes asistir, respóndenos por WhatsApp para reprogramar. ·
             <a href="${sitio}" style="color:#5a6b85">${sitio.replace(/^https?:\/\//, "")}</a></p>
        </div>
      </div>`;

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${resendKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: remitente,
        to: [p.correo],
        subject: `Recordatorio: clase de prueba de ${p.nombre} mañana`,
        html,
      }),
    });
    if (r.ok) {
      await sb.from("clases_prueba").update({ recordatorio_enviado: true }).eq("id", p.id);
      enviados++;
    } else {
      fallidos.push(p.id);
    }
  }
  return json({ fecha: manana, enviados, fallidos });
});
