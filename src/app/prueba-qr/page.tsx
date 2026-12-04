import type { Metadata } from "next";
import { Cabecera } from "@/components/Cabecera";
import { PruebaQR } from "@/components/PruebaQR";

export const metadata: Metadata = {
  title: "Prueba de QR",
  robots: { index: false, follow: false },
};

export default function PaginaPruebaQR() {
  return (
    <>
      <Cabecera simple />
      <main id="contenido" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="text-[clamp(2rem,5vw,3rem)] text-elite">Prueba de QR</h1>
        <p className="mt-2 max-w-2xl text-niebla">
          Página interna para comprobar que los carnets se leen bien con la cámara de este celular. No registra asistencias.
        </p>
        <PruebaQR />
      </main>
    </>
  );
}
