// Solo el cron (o un administrador con la clave secreta) puede ejecutar estas funciones.
export function autorizado(req: Request): boolean {
  const esperado = Deno.env.get("CRON_SECRET");
  if (!esperado) return false;
  const recibido = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (recibido.length !== esperado.length) return false;
  let dif = 0;
  for (let i = 0; i < esperado.length; i++) dif |= recibido.charCodeAt(i) ^ esperado.charCodeAt(i);
  return dif === 0;
}

export const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json; charset=utf-8" } });

/** Fecha de hoy en Arequipa (UTC-5, sin horario de verano), desplazada `dias`. */
export function fechaLima(dias = 0): string {
  const ahora = new Date(Date.now() - 5 * 3600_000 + dias * 86_400_000);
  return ahora.toISOString().slice(0, 10);
}
