import type { Metadata } from "next";
import { Cabecera } from "@/components/Cabecera";
import { Cuenta } from "@/components/cuenta/Cuenta";

export const metadata: Metadata = {
  title: "Mi cuenta",
  description: "Paga la mensualidad, revisa las clases que quedan y muestra el carnet digital de tu hijo en Fútbol Élite AQP.",
  alternates: { canonical: "/cuenta" },
  robots: { index: false, follow: true },
};

export default function PaginaCuenta() {
  return (
    <>
      <a href="#contenido" className="salto">Saltar al contenido</a>
      <Cabecera simple />
      <main id="contenido" tabIndex={-1} className="min-h-[calc(100dvh-4.25rem)] bg-[#f7f9fc] outline-none">
        <Cuenta />
      </main>
    </>
  );
}
