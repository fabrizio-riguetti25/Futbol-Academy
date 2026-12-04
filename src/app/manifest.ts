import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fútbol Élite AQP",
    short_name: "Élite AQP",
    description: "Academia de fútbol en Arequipa: horarios, pagos, asistencia y carnet digital.",
    start_url: "/cuenta",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#163a75",
    lang: "es-PE",
    categories: ["sports", "education"],
    icons: [
      { src: "/brand/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Mi cuenta", url: "/cuenta" },
      { name: "Tomar asistencia", url: "/panel#asistencia" },
    ],
  };
}
