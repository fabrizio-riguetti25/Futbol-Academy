import type { Metadata } from "next";
import { Cabecera } from "@/components/Cabecera";
import { PanelAcademia } from "@/components/panel/Panel";

export const metadata: Metadata = {
  title: "Panel de la academia",
  robots: { index: false, follow: false },
};

export default function PaginaPanel() {
  return (
    <>
      <a href="#contenido" className="salto">Saltar al contenido</a>
      <Cabecera simple />
      <main id="contenido" tabIndex={-1} className="min-h-[calc(100dvh-4.25rem)] bg-[#f7f9fc] outline-none">
        <PanelAcademia />
      </main>
    </>
  );
}
