/** Evento de calendario para la clase de prueba (.ics y enlace de Google Calendar). Hora de Arequipa (UTC-5). */

type Evento = { titulo: string; fecha: string; inicio: string; fin: string; lugar: string; detalle: string };

function utc(fecha: string, hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCHours(h + 5, m, 0, 0); // UTC-5 → UTC
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapar(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function archivoIcs(e: Evento): string {
  const uid = `${e.fecha}-${e.inicio.replace(":", "")}-${Math.random().toString(36).slice(2)}@futboleliteaqp`;
  const ahora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Futbol Elite AQP//Clase de prueba//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${ahora}`,
    `DTSTART:${utc(e.fecha, e.inicio)}`,
    `DTEND:${utc(e.fecha, e.fin)}`,
    `SUMMARY:${escapar(e.titulo)}`,
    `LOCATION:${escapar(e.lugar)}`,
    `DESCRIPTION:${escapar(e.detalle)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapar(e.titulo)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function enlaceGoogleCalendar(e: Evento): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.titulo,
    dates: `${utc(e.fecha, e.inicio)}/${utc(e.fecha, e.fin)}`,
    location: e.lugar,
    details: e.detalle,
    ctz: "America/Lima",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function descargarIcs(e: Evento, nombreArchivo = "clase-de-prueba-futbol-elite.ics") {
  const blob = new Blob([archivoIcs(e)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type { Evento };
