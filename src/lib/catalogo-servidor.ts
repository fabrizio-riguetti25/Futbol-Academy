import "server-only";
import { cacheLife } from "next/cache";
import { CATALOGO_BASE, type Ajustes, type Catalogo, type Plan, type Sede } from "./catalogo";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CLAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function leer<T>(ruta: string): Promise<T> {
  const r = await fetch(`${URL_SB}/rest/v1/${ruta}`, {
    headers: { apikey: CLAVE!, Authorization: `Bearer ${CLAVE}` },
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.json() as Promise<T>;
}

/** Catálogo público (sedes, horarios, planes, ajustes). Se refresca cada pocos minutos. */
export async function obtenerCatalogo(): Promise<Catalogo> {
  "use cache";
  cacheLife("minutes");
  if (!URL_SB || !CLAVE) return CATALOGO_BASE;
  try {
    const [sedes, planes, filas] = await Promise.all([
      leer<Sede[]>("sedes?select=id,nombre,cancha,direccion,distrito,lat,lng,maps_url,horarios,orden&activa=eq.true&order=orden"),
      leer<Plan[]>("planes?select=*&activo=eq.true&order=orden"),
      leer<{ clave: string; valor: unknown }[]>("ajustes?select=clave,valor"),
    ]);
    if (!sedes.length || !planes.length) return CATALOGO_BASE;
    const ajustes = { ...CATALOGO_BASE.ajustes } as Ajustes;
    for (const f of filas) (ajustes as Record<string, unknown>)[f.clave] = f.valor;
    return { sedes, planes: planes.map((p) => ({ ...p, precio: Number(p.precio) })), ajustes, origen: "supabase" };
  } catch {
    return CATALOGO_BASE;
  }
}
