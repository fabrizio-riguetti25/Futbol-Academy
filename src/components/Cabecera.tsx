import Link from "next/link";
import { Escudo } from "./Escudo";
import { IconoUsuario, IconoWhatsApp } from "./iconos";
import { SITIO, enlaceWhatsApp } from "@/lib/sitio";

const NAV = [
  { href: "/#entrenamos", texto: "Así entrenamos" },
  { href: "/#horarios", texto: "Horarios y sedes" },
  { href: "/#categorias", texto: "Categorías" },
  { href: "/#clase-gratis", texto: "Clase gratis" },
];

export function Cabecera({ simple = false }: { simple?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-malla-200 bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[4.75rem] lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-md text-tinta no-underline" aria-label="Fútbol Élite AQP, inicio">
          <Escudo tamano={40} decorativo className="h-11 w-auto lg:h-12" />
          <span className="leading-none">
            <span className="block font-slab text-[1.15rem] text-elite lg:text-[1.3rem]">Fútbol Élite</span>
            <span className="mt-0.5 block font-cond text-[0.8rem] font-semibold tracking-[0.14em] text-rojo">AREQUIPA</span>
          </span>
        </Link>

        {!simple && (
          <nav aria-label="Secciones" className="ml-6 hidden xl:block">
            <ul className="flex items-center gap-1">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className="rounded-md px-3 py-2 font-cond text-[1.02rem] font-semibold text-tinta no-underline transition-colors hover:bg-malla hover:text-elite"
                  >
                    {n.texto}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Link href="/cuenta" className="boton boton-linea boton-chico gap-2 !px-3 sm:!px-4">
            <IconoUsuario />
            <span>Mi cuenta</span>
          </Link>
          <a
            href={enlaceWhatsApp("Hola, quiero información sobre las clases de Fútbol Élite AQP.")}
            className="boton boton-verde boton-chico gap-2 !px-3 sm:!px-4"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Escríbenos por WhatsApp al ${SITIO.whatsappVisible}`}
          >
            <IconoWhatsApp />
            <span className="hidden tabular sm:inline">{SITIO.whatsappVisible}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
