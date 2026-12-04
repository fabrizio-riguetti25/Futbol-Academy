/** Tipos y lógica pura del catálogo (sin dependencias de servidor ni navegador). */

export type Horario = {
  plan_id: string;
  /** Días ISO: 1 lunes … 7 domingo */
  dias: number[];
  inicio: string; // "19:00"
  fin: string;
  referencial: boolean;
};

export type Sede = {
  id: string;
  nombre: string;
  cancha: string;
  direccion: string;
  distrito: string;
  lat: number | null;
  lng: number | null;
  maps_url: string | null;
  horarios: Horario[];
  orden: number;
};

export type Plan = {
  id: string;
  nombre: string;
  descripcion: string;
  edad_min: number;
  edad_max: number;
  especialidad: boolean;
  clases: number;
  precio: number;
  referencial: boolean;
  orden: number;
  activo?: boolean;
};

export type Ajustes = {
  matricula: { monto: number; referencial: boolean };
  pago: {
    titular: string;
    yape: string;
    plin: string;
    banco: string;
    qr_url: string | null;
    referencial: boolean;
  };
  empresa: { razon_social: string; ruc: string; referencial: boolean };
};

export type Catalogo = { sedes: Sede[]; planes: Plan[]; ajustes: Ajustes; origen: "supabase" | "base" };

/** Mismo contenido que supabase/seed.sql: se usa si Supabase no está configurado o no responde. */
export const CATALOGO_BASE: Catalogo = {
  origen: "base",
  sedes: [
    {
      id: "yanahuara",
      nombre: "Yanahuara",
      cancha: "Arena Green",
      direccion: "Puente Bajo Grau",
      distrito: "Yanahuara",
      lat: -16.3949,
      lng: -71.5418,
      maps_url: "https://www.google.com/maps/search/?api=1&query=Arena+Green+Puente+Bajo+Grau+Arequipa",
      orden: 1,
      horarios: [
        { plan_id: "menores-4-8", dias: [2, 4], inicio: "16:00", fin: "17:00", referencial: true },
        { plan_id: "menores-9-12", dias: [2, 4], inicio: "17:00", fin: "18:00", referencial: true },
        { plan_id: "libre-varones", dias: [1, 3], inicio: "19:00", fin: "20:00", referencial: false },
      ],
    },
    {
      id: "bustamante",
      nombre: "José Luis Bustamante y Rivero",
      cancha: "Mi Barrunto",
      direccion: "Av. Dolores",
      distrito: "José Luis Bustamante y Rivero",
      lat: -16.4228,
      lng: -71.5203,
      maps_url: "https://www.google.com/maps/search/?api=1&query=Mi+Barrunto+Avenida+Dolores+Arequipa",
      orden: 2,
      horarios: [
        { plan_id: "menores-4-8", dias: [1, 3], inicio: "16:00", fin: "17:00", referencial: true },
        { plan_id: "menores-9-12", dias: [1, 3], inicio: "17:00", fin: "18:00", referencial: true },
        { plan_id: "arqueros", dias: [2, 4, 5], inicio: "17:00", fin: "18:00", referencial: true },
        { plan_id: "libre-varones", dias: [2, 4], inicio: "19:00", fin: "20:00", referencial: false },
        { plan_id: "libre-varones", dias: [2, 4], inicio: "20:00", fin: "21:00", referencial: false },
      ],
    },
    {
      id: "cerro-colorado",
      nombre: "Cerro Colorado",
      cancha: "El Clásico",
      direccion: "Av. Metropolitana",
      distrito: "Cerro Colorado",
      lat: -16.3765,
      lng: -71.5585,
      maps_url:
        "https://www.google.com/maps/search/?api=1&query=El+Clasico+Avenida+Metropolitana+Cerro+Colorado+Arequipa",
      orden: 3,
      horarios: [{ plan_id: "libre-varones", dias: [2, 4], inicio: "19:00", fin: "20:00", referencial: false }],
    },
  ],
  planes: [
    {
      id: "menores-4-8",
      nombre: "Menores 4 a 8 años",
      descripcion: "Coordinación, primer contacto con el balón y juego en equipo.",
      edad_min: 4,
      edad_max: 8,
      especialidad: false,
      clases: 8,
      precio: 120,
      referencial: true,
      orden: 1,
    },
    {
      id: "menores-9-12",
      nombre: "Menores 9 a 12 años",
      descripcion: "Técnica, táctica básica y partidos formativos.",
      edad_min: 9,
      edad_max: 12,
      especialidad: false,
      clases: 8,
      precio: 120,
      referencial: true,
      orden: 2,
    },
    {
      id: "arqueros",
      nombre: "Arqueros 8 a 16 años",
      descripcion: "Entrenamiento específico de arqueros: blocaje, caídas, salidas y juego con los pies.",
      edad_min: 8,
      edad_max: 16,
      especialidad: true,
      clases: 12,
      precio: 150,
      referencial: true,
      orden: 3,
    },
    {
      id: "libre-varones",
      nombre: "Categoría libre varones",
      descripcion: "Para mayores de 18. Después del trabajo, el partido recién comienza.",
      edad_min: 18,
      edad_max: 70,
      especialidad: false,
      clases: 8,
      precio: 150,
      referencial: false,
      orden: 4,
    },
  ],
  ajustes: {
    matricula: { monto: 50, referencial: true },
    pago: {
      titular: "Fútbol Élite AQP (referencial)",
      yape: "963 479 228",
      plin: "963 479 228",
      banco: "Cuenta por confirmar",
      qr_url: null,
      referencial: true,
    },
    empresa: { razon_social: "Por confirmar (referencial)", ruc: "Por confirmar (referencial)", referencial: true },
  },
};

const DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const DIAS_CORTOS = ["", "lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

export function textoDias(dias: number[], corto = false): string {
  const n = [...dias].sort((a, b) => a - b).map((d) => (corto ? DIAS_CORTOS[d] : DIAS[d]));
  if (n.length <= 1) return n.join("");
  return `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`;
}

export function hora12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const sufijo = h >= 12 ? "p. m." : "a. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${sufijo}`;
}

export function textoTurno(h: Horario): string {
  return `${capitalizar(textoDias(h.dias))}, de ${hora12(h.inicio)} a ${hora12(h.fin)}`;
}

export function capitalizar(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function soles(n: number): string {
  return `S/ ${Number(n).toLocaleString("es-PE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/** Planes que le corresponden a una edad. `arquero` añade la especialidad si aplica. */
export function planesParaEdad(planes: Plan[], edad: number, arquero = false): Plan[] {
  return planes
    .filter((p) => edad >= p.edad_min && edad <= p.edad_max && (arquero ? p.especialidad : !p.especialidad))
    .sort((a, b) => a.orden - b.orden);
}

export type TurnoResuelto = { plan: Plan; horario: Horario };

/** Turnos de una sede para una edad. Vacío si esa sede no tiene grupo para esa edad. */
export function turnosPara(c: Pick<Catalogo, "planes">, sede: Sede, edad: number, arquero = false): TurnoResuelto[] {
  const planes = planesParaEdad(c.planes, edad, arquero);
  const salida: TurnoResuelto[] = [];
  for (const plan of planes) {
    for (const horario of sede.horarios) if (horario.plan_id === plan.id) salida.push({ plan, horario });
  }
  return salida;
}

/** Sedes donde sí hay grupo para esa edad. */
export function sedesConGrupo(c: Catalogo, edad: number, arquero = false): Sede[] {
  return c.sedes.filter((s) => turnosPara(c, s, edad, arquero).length > 0);
}

/** Fecha de hoy en Arequipa (UTC-5, sin horario de verano), como YYYY-MM-DD. */
export function hoyLima(base = new Date()): string {
  const lima = new Date(base.getTime() - 5 * 3600_000);
  return lima.toISOString().slice(0, 10);
}

/** Día ISO (1-7) de una fecha YYYY-MM-DD. */
export function diaIso(fecha: string): number {
  const d = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function sumarDias(fecha: string, n: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Próximas fechas de clase de un horario a partir de mañana (o de hoy si aún no empieza). */
export function proximasFechas(h: Horario, cantidad = 4, ahora = new Date()): string[] {
  const hoy = hoyLima(ahora);
  const lima = new Date(ahora.getTime() - 5 * 3600_000);
  const minutosAhora = lima.getUTCHours() * 60 + lima.getUTCMinutes();
  const [hh, mm] = h.inicio.split(":").map(Number);
  const salida: string[] = [];
  for (let i = 0; i < 28 && salida.length < cantidad; i++) {
    const f = sumarDias(hoy, i);
    if (!h.dias.includes(diaIso(f))) continue;
    if (i === 0 && minutosAhora > hh * 60 + mm - 60) continue; // hoy, solo si falta más de una hora
    salida.push(f);
  }
  return salida;
}

export function fechaLarga(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  return capitalizar(
    d.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }),
  );
}

export function fechaCorta(fecha: string | null | undefined): string {
  if (!fecha) return "—";
  const d = new Date(`${fecha.slice(0, 10)}T12:00:00Z`);
  return d.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Sede sugerida para tomar asistencia: la que tiene clase hoy más cerca de la hora actual. */
export function sedeDelMomento(sedes: Sede[], ahora = new Date()): string | null {
  const hoy = hoyLima(ahora);
  const dia = diaIso(hoy);
  const lima = new Date(ahora.getTime() - 5 * 3600_000);
  const min = lima.getUTCHours() * 60 + lima.getUTCMinutes();
  let mejor: { id: string; dist: number } | null = null;
  for (const s of sedes) {
    for (const h of s.horarios) {
      if (!h.dias.includes(dia)) continue;
      const [a, b] = h.inicio.split(":").map(Number);
      const [c, d] = h.fin.split(":").map(Number);
      const ini = a * 60 + b;
      const fin = c * 60 + d;
      const dist = min >= ini - 45 && min <= fin ? 0 : Math.min(Math.abs(min - ini), Math.abs(min - fin));
      if (!mejor || dist < mejor.dist) mejor = { id: s.id, dist };
    }
  }
  return mejor?.id ?? null;
}

export function edadDesde(fechaNacimiento: string, hoy = hoyLima()): number {
  const [y, m, d] = fechaNacimiento.split("-").map(Number);
  const [hy, hm, hd] = hoy.split("-").map(Number);
  let edad = hy - y;
  if (hm < m || (hm === m && hd < d)) edad--;
  return edad;
}
