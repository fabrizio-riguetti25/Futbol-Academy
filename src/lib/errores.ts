/** Convierte cualquier error (Supabase Auth, PostgREST, Storage, red) en un mensaje claro en español. */
const AUTH: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Confirma tu correo antes de ingresar. Revisa tu bandeja de entrada o spam.",
  user_already_exists: "Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña.",
  email_exists: "Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña.",
  weak_password: "La contraseña no es segura. Usa 12 o más caracteres con mayúscula, minúscula, número y símbolo, y que no haya aparecido en filtraciones.",
  same_password: "La nueva contraseña debe ser distinta de la anterior.",
  over_email_send_rate_limit: "Enviamos demasiados correos seguidos. Espera unos minutos e inténtalo otra vez.",
  over_request_rate_limit: "Demasiados intentos. Espera un momento e inténtalo otra vez.",
  email_address_invalid: "Ese correo no es válido.",
  validation_failed: "Revisa los datos e inténtalo otra vez.",
  session_not_found: "Tu sesión terminó. Vuelve a ingresar.",
  refresh_token_not_found: "Tu sesión terminó. Vuelve a ingresar.",
  otp_expired: "El enlace del correo venció. Pide uno nuevo.",
  signup_disabled: "Por ahora no se pueden crear cuentas. Escríbenos por WhatsApp.",
};

const TEXTOS: [RegExp, string][] = [
  [/invalid login credentials/i, AUTH.invalid_credentials],
  [/email not confirmed/i, AUTH.email_not_confirmed],
  [/already registered|already been registered/i, AUTH.user_already_exists],
  [/password.*(pwned|leaked|breach|known)/i, "Esa contraseña apareció en filtraciones de internet. Elige otra."],
  [/password should|weak password/i, AUTH.weak_password],
  [/rate limit|too many/i, AUTH.over_request_rate_limit],
  [/failed to fetch|networkerror|load failed|network request failed/i, "Sin conexión. Revisa tu internet e inténtalo otra vez."],
  [/jwt expired|invalid jwt/i, AUTH.session_not_found],
  [/payload too large|maximum allowed size|exceeded the maximum/i, "La imagen pesa más de 2 MB. Envía una captura más liviana."],
  [/mime type|invalid_mime_type/i, "Solo aceptamos imágenes JPG, PNG o WEBP."],
  [/row-level security|permission denied|not allowed/i, "No tienes permiso para hacer esto."],
  [/duplicate key/i, "Ese registro ya existe."],
  [/SUPABASE_NO_CONFIGURADO/, "El sistema de cuentas aún no está conectado. Escríbenos por WhatsApp."],
];

type ErrorLike = { code?: string; message?: string; error_description?: string; details?: string; hint?: string };

export function mensajeError(e: unknown): string {
  if (!e) return "Algo salió mal. Inténtalo otra vez.";
  const err = (typeof e === "object" ? e : { message: String(e) }) as ErrorLike;
  if (err.code && AUTH[err.code]) return AUTH[err.code];
  const texto = err.message || err.error_description || "";
  // Errores lanzados por nuestras funciones SQL (P0001 / 22023 / 42501) ya vienen en español.
  if (err.code && ["P0001", "22023", "42501"].includes(err.code) && /[áéíóúñ¿¡]|\b(el|la|los|tu|para|con)\b/i.test(texto)) {
    return texto;
  }
  for (const [re, msg] of TEXTOS) if (re.test(texto)) return msg;
  if (/[áéíóúñ]/i.test(texto)) return texto;
  return "Algo salió mal. Inténtalo otra vez o escríbenos por WhatsApp.";
}
