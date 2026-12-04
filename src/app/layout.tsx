import type { Metadata, Viewport } from "next";
import { Alfa_Slab_One, Barlow, Barlow_Semi_Condensed } from "next/font/google";
import { SITIO } from "@/lib/sitio";
import "./globals.css";

const alfa = Alfa_Slab_One({ weight: "400", subsets: ["latin"], variable: "--font-alfa", display: "swap" });
const barlow = Barlow({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-barlow", display: "swap" });
const barlowCond = Barlow_Semi_Condensed({
  weight: ["600", "700"],
  subsets: ["latin"],
  variable: "--font-barlow-cond",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITIO.url),
  title: {
    default: "Fútbol Élite AQP · Academia de fútbol en Arequipa",
    template: "%s · Fútbol Élite AQP",
  },
  description: SITIO.descripcion,
  applicationName: SITIO.nombre,
  keywords: [
    "academia de fútbol Arequipa",
    "escuela de fútbol para niños Arequipa",
    "entrenamiento de arqueros Arequipa",
    "fútbol Yanahuara",
    "fútbol Cerro Colorado",
    "fútbol José Luis Bustamante y Rivero",
    "clase de prueba gratis fútbol",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_PE",
    url: "/",
    siteName: SITIO.nombre,
    title: "Fútbol Élite AQP · ¡Únete a la élite del fútbol!",
    description: SITIO.descripcion,
  },
  twitter: { card: "summary_large_image", title: "Fútbol Élite AQP", description: SITIO.descripcion },
  formatDetection: { telephone: false },
  appleWebApp: { capable: true, title: SITIO.nombreCorto, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#163a75",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={`${alfa.variable} ${barlow.variable} ${barlowCond.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
