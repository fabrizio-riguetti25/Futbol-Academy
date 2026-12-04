import Link from "next/link";
import { Escudo, Barras } from "./Escudo";
import { IconoFacebook, IconoInstagram, IconoTikTok, IconoUbicacion, IconoWhatsApp } from "./iconos";
import { SITIO, enlaceWhatsApp } from "@/lib/sitio";
import type { Sede } from "@/lib/catalogo";

export function Pie({ sedes }: { sedes: Sede[] }) {
  const anio = 2026;
  return (
    <footer className="tela-noche sobre-azul text-white">
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-16 sm:px-6 lg:px-8 lg:pb-12">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1.6fr_1fr]">
          <div>
            <div className="flex items-center gap-4">
              <Escudo tamano={72} fondo decorativo className="h-24 w-auto" />
              <p className="font-slab text-2xl leading-tight">
                Fútbol Élite
                <br />
                <span className="text-cielo">Arequipa</span>
              </p>
            </div>
            <p className="mt-5 max-w-sm text-[1.02rem] text-cielo">
              Somos más que un club: una familia que forma a niños, jóvenes y adultos a través del fútbol.
            </p>
          </div>

          <div>
            <h2 className="flex items-center gap-3 font-cond text-lg font-bold text-white">
              <Barras /> Sedes
            </h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-3 lg:grid-cols-3">
              {sedes.map((s) => (
                <li key={s.id}>
                  <p className="font-semibold leading-snug">{s.nombre}</p>
                  <p className="text-cielo">
                    {s.cancha} · {s.direccion}
                  </p>
                  {s.maps_url && (
                    <a
                      className="mt-1.5 inline-flex items-center gap-1.5 font-semibold text-white underline decoration-rojo decoration-2 underline-offset-4 hover:text-cielo"
                      href={s.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <IconoUbicacion /> Ver en el mapa
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="flex items-center gap-3 font-cond text-lg font-bold">
              <Barras /> Contacto
            </h2>
            <ul className="mt-5 space-y-3">
              <li>
                <a
                  href={enlaceWhatsApp("Hola, quiero información sobre las clases de Fútbol Élite AQP.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 font-semibold text-white no-underline hover:text-cielo"
                >
                  <IconoWhatsApp /> <span className="tabular">{SITIO.whatsappVisible}</span>
                </a>
              </li>
              <li>
                <a href={SITIO.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 font-semibold text-white no-underline hover:text-cielo">
                  <IconoInstagram /> @{SITIO.instagram}
                </a>
              </li>
              <li>
                <a href={SITIO.tiktokUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 font-semibold text-white no-underline hover:text-cielo">
                  <IconoTikTok /> @{SITIO.tiktok}
                </a>
              </li>
              {SITIO.facebookUrl && (
                <li>
                  <a href={SITIO.facebookUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 font-semibold text-white no-underline hover:text-cielo">
                    <IconoFacebook /> Facebook
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/15 pt-6 text-[0.95rem] text-cielo sm:flex-row sm:items-center sm:justify-between">
          <p>© {anio} Fútbol Élite AQP. Arequipa, Perú.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacidad" className="text-white underline underline-offset-4 hover:text-cielo">
              Privacidad y condiciones
            </Link>
            <Link href="/cuenta" className="text-white underline underline-offset-4 hover:text-cielo">
              Mi cuenta
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
