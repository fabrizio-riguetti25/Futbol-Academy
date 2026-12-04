/** Datos de contacto y marca. Lo marcado como "referencial" debe confirmarse con la academia. */
export const SITIO = {
  nombre: "Fútbol Élite AQP",
  nombreCorto: "Élite AQP",
  descripcion:
    "Academia de fútbol en Arequipa para niños desde 4 años, arqueros y adultos. Tres sedes: Yanahuara, José Luis Bustamante y Rivero y Cerro Colorado. Agenda tu clase gratis.",
  /** Dominio referencial: cámbialo con NEXT_PUBLIC_SITE_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://futboleliteaqp.netlify.app").replace(/\/$/, ""),
  whatsapp: "51963479228",
  whatsappVisible: "963 479 228",
  instagram: "futboleliteaqp",
  instagramUrl: "https://www.instagram.com/futboleliteaqp/",
  tiktok: "futbol.elite.aqp",
  tiktokUrl: "https://www.tiktok.com/@futbol.elite.aqp",
  /** Sin confirmar: déjalo vacío hasta tener la página real. */
  facebookUrl: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
  lema: "¡Únete a la élite del fútbol!",
} as const;

export function enlaceWhatsApp(mensaje: string): string {
  return `https://wa.me/${SITIO.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}

export function enlaceWhatsAppA(celular: string, mensaje: string): string {
  const numero = celular.replace(/\D/g, "");
  const conPais = numero.startsWith("51") && numero.length === 11 ? numero : `51${numero}`;
  return `https://wa.me/${conPais}?text=${encodeURIComponent(mensaje)}`;
}
