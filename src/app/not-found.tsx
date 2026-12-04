import Link from "next/link";
import { Cabecera } from "@/components/Cabecera";

export default function NoEncontrado() {
  return (
    <>
      <Cabecera simple />
      <main id="contenido" className="tela sobre-azul grid min-h-[calc(100dvh-4.25rem)] place-items-center px-4 text-white">
        <div className="text-center">
          <p className="font-slab text-[clamp(6rem,24vw,12rem)] leading-none text-transparent [-webkit-text-stroke:3px_white]" aria-hidden="true">
            404
          </p>
          <h1 className="mt-4 text-[clamp(1.8rem,5vw,2.8rem)]">Esta página se fue fuera de la cancha</h1>
          <p className="mx-auto mt-3 max-w-md text-cielo">Revisa la dirección o vuelve al inicio para ver horarios y agendar tu clase gratis.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/" className="boton boton-rojo">Volver al inicio</Link>
            <Link href="/#horarios" className="boton boton-linea">Ver horarios</Link>
          </div>
        </div>
      </main>
    </>
  );
}
