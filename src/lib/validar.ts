/** Validaciones compartidas por formularios. Toda regla se repite en el servidor (SQL / Supabase). */

export function limpiarCelular(v: string): string {
  return v.replace(/\D/g, "").replace(/^51(?=9\d{8}$)/, "");
}

export function celularValido(v: string): boolean {
  return /^9\d{8}$/.test(limpiarCelular(v));
}

export function formatoCelular(v: string): string {
  const d = limpiarCelular(v);
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : v;
}

export type ReglaClave = { id: string; texto: string; ok: boolean };

export function reglasClave(clave: string): ReglaClave[] {
  return [
    { id: "largo", texto: "12 caracteres o más", ok: clave.length >= 12 },
    { id: "mayus", texto: "Una mayúscula", ok: /[A-ZÁÉÍÓÚÑ]/.test(clave) },
    { id: "minus", texto: "Una minúscula", ok: /[a-záéíóúñ]/.test(clave) },
    { id: "numero", texto: "Un número", ok: /\d/.test(clave) },
    { id: "simbolo", texto: "Un símbolo (por ejemplo ! # $ ?)", ok: /[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(clave) },
  ];
}

export function claveSegura(clave: string): boolean {
  return reglasClave(clave).every((r) => r.ok);
}

/**
 * Revisa si la contraseña apareció en filtraciones (Have I Been Pwned, k-anonimato:
 * solo se envían los 5 primeros caracteres del hash SHA-1, nunca la contraseña).
 * Devuelve null si no se pudo consultar (Supabase vuelve a revisarlo si está activado).
 */
export async function claveFiltrada(clave: string): Promise<boolean | null> {
  try {
    const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(clave));
    const hash = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const r = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const resto = hash.slice(5);
    const texto = await r.text();
    return texto.split("\n").some((l) => {
      const [suf, n] = l.trim().split(":");
      return suf === resto && Number(n) > 0;
    });
  } catch {
    return null;
  }
}

export const IMAGEN_MAX_BYTES = 2 * 1024 * 1024;

/** Comprueba el tipo real del archivo por sus primeros bytes (no confía en la extensión). */
export async function tipoRealImagen(archivo: File): Promise<"jpg" | "png" | "webp" | null> {
  const b = new Uint8Array(await archivo.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a) return "png";
  if (
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) return "webp";
  return null;
}

export async function validarCaptura(archivo: File | null): Promise<{ ok: true; ext: "jpg" | "png" | "webp" } | { ok: false; error: string }> {
  if (!archivo) return { ok: false, error: "Sube la captura del pago." };
  if (archivo.size > IMAGEN_MAX_BYTES) return { ok: false, error: "La imagen pesa más de 2 MB. Envía una captura más liviana." };
  const tipo = await tipoRealImagen(archivo);
  if (!tipo) return { ok: false, error: "El archivo no es una imagen JPG, PNG o WEBP." };
  // Confirmar que el navegador puede decodificarla (descarta archivos corruptos o disfrazados)
  try {
    const bmp = await createImageBitmap(archivo);
    const ok = bmp.width > 0 && bmp.height > 0;
    bmp.close();
    if (!ok) throw new Error();
  } catch {
    return { ok: false, error: "No pudimos abrir la imagen. Toma la captura otra vez." };
  }
  return { ok: true, ext: tipo };
}

export const MIME: Record<"jpg" | "png" | "webp", string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
