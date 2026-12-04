import Image from "next/image";
import { Barras } from "../Escudo";
import {
  IconoFacebook,
  IconoInstagram,
  IconoReloj,
  IconoTikTok,
  IconoUbicacion,
} from "../iconos";
import { type Catalogo, type Plan, type Sede, capitalizar, hora12, soles, textoDias } from "@/lib/catalogo";
import { SITIO } from "@/lib/sitio";

/* ───────────── Portada ───────────── */

export function Portada() {
  return (
    <section className="tela sobre-azul relative overflow-hidden text-white" aria-labelledby="titulo-portada">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-14 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="order-2 lg:order-1">
          <h1 id="titulo-portada" className="text-[clamp(2.7rem,8.4vw,5.6rem)] leading-[0.98]">
            <span className="titular-linea">¡Únete a la</span>
            <span className="titular-linea">élite del</span>
            <span className="titular-linea">
              <span className="titular-banda -ml-[0.12em] inline-block bg-rojo px-[0.12em] pb-[0.04em] shadow-[0_14px_30px_-14px_rgb(0_0_0/0.6)]">
                fútbol!
              </span>
            </span>
          </h1>
          <p className="mt-6 max-w-[36rem] text-[1.12rem] leading-relaxed text-white/90 sm:text-[1.25rem]">
            Clases para niños desde 4 años, arqueros y adultos en 3 sedes de Arequipa: Yanahuara, José Luis Bustamante y Rivero y
            Cerro Colorado.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#clase-gratis" className="boton boton-rojo text-[1.15rem] sm:px-7" data-agendar>
              Agenda tu clase gratis
            </a>
            <a href="#horarios" className="boton boton-linea text-[1.15rem] sm:px-7">
              Ver horarios
            </a>
          </div>
          <a
            href={SITIO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex items-center gap-2 font-cond text-[1.05rem] font-semibold text-white/90 no-underline hover:text-white"
          >
            <IconoInstagram /> Míranos entrenar en @{SITIO.instagram}
          </a>
        </div>

        <figure className="foto-entrada relative order-1 lg:order-2">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-panel)] bg-elite-700 shadow-[var(--shadow-tela)] sm:aspect-[16/9] lg:aspect-[4/5]">
            <Image
              src="/img/portada.jpg"
              alt="Dos alumnos de Fútbol Élite con el uniforme azul de la academia, sonriendo en la cancha"
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[50%_30%]"
            />
          </div>
          {/* Franjas del escudo cruzando el borde de la foto */}
          <div className="pointer-events-none absolute -bottom-5 left-5 flex items-end gap-2 sm:left-8 lg:-bottom-7 lg:-left-6" aria-hidden="true">
            {[38, 54, 70, 86].map((h, i) => (
              <span key={h} className="barra-portada block w-3 bg-rojo lg:w-4" style={{ height: h, animationDelay: `${300 + i * 70}ms` }} />
            ))}
          </div>
        </figure>
      </div>
    </section>
  );
}

/* ───────────── Así entrenamos ───────────── */

const FOTOS = [
  { src: "/img/entrenamiento-01.jpg", alt: "Alumno con camiseta número 26 conduciendo el balón entre conos, con el Misti al fondo" },
  { src: "/img/entrenamiento-02.jpg", alt: "Dos alumnos con el uniforme azul de la academia posando en la cancha" },
  { src: "/img/entrenamiento-03.jpg", alt: "Entrenador practicando pases con un niño en la cancha sintética" },
  { src: "/img/entrenamiento-04.jpg", alt: "Entrenador con dos alumnos durante un ejercicio, el volcán al fondo" },
  { src: "/img/entrenamiento-05.jpg", alt: "Alumno con el número 8 de espaldas, listo para patear" },
  { src: "/img/entrenamiento-06.jpg", alt: "Niños entrenando bajo la malla de sombra de la cancha" },
  { src: "/img/entrenamiento-07.jpg", alt: "Adulto de la categoría libre haciendo control de balón por la noche" },
  { src: "/img/entrenamiento-08.jpg", alt: "Niño sonriendo con el peto de entrenamiento" },
];

export function AsiEntrenamos() {
  return (
    <section id="entrenamos" className="py-16 sm:py-20 lg:py-24" aria-labelledby="titulo-entrenamos">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <h2 id="titulo-entrenamos" className="flex items-end gap-4 text-[clamp(2.1rem,5vw,3.4rem)] text-elite">
              Así entrenamos <Barras className="mb-2 hidden sm:inline-flex" />
            </h2>
            <p className="mt-3 text-[1.1rem] text-niebla">Fotos de nuestras sedes. Cada semana subimos más en Instagram y TikTok.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={SITIO.instagramUrl} target="_blank" rel="noopener noreferrer" className="boton boton-azul">
              <IconoInstagram /> Síguenos en Instagram
            </a>
            <a href={SITIO.tiktokUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-elite underline underline-offset-4 hover:text-rojo-700">
              <IconoTikTok /> TikTok
            </a>
            {SITIO.facebookUrl && (
              <a href={SITIO.facebookUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-elite underline underline-offset-4 hover:text-rojo-700">
                <IconoFacebook /> Facebook
              </a>
            )}
          </div>
        </div>
      </div>

      <ul
        className="mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:px-6 lg:mx-auto lg:grid lg:max-w-7xl lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:px-8 lg:pb-0 [&::-webkit-scrollbar]:hidden"
        aria-label="Fotos de entrenamientos"
      >
        {FOTOS.map((f, i) => (
          <li key={f.src} className="w-[72vw] max-w-[19rem] shrink-0 snap-start sm:w-[42vw] lg:w-auto lg:max-w-none">
            <a
              href={SITIO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-[4/5] overflow-hidden rounded-[10px] bg-malla"
              aria-label={`${f.alt}. Ver más en Instagram`}
            >
              <Image
                src={f.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 23vw, (min-width: 640px) 42vw, 72vw"
                className="object-cover transition-transform duration-700 ease-[var(--ease-salida)] group-hover:scale-[1.04]"
                loading={i < 2 ? "eager" : "lazy"}
              />
              <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-noche/80 to-transparent p-3 pt-10 font-cond text-[0.95rem] font-semibold text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                <IconoInstagram /> Ver en Instagram
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────────── Horarios y sedes ───────────── */

function nombrePlan(planes: Plan[], id: string) {
  return planes.find((p) => p.id === id)?.nombre ?? id;
}

function TarjetaSede({ sede, planes }: { sede: Sede; planes: Plan[] }) {
  // Agrupar horarios por plan, respetando el orden de los planes
  const grupos = planes
    .map((p) => ({ plan: p, horarios: sede.horarios.filter((h) => h.plan_id === p.id) }))
    .filter((g) => g.horarios.length);
  return (
    <article className="flex flex-col overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-suave)]">
      <header className="tela sobre-azul relative px-6 pb-5 pt-6 text-white">
        <p className="flex items-center gap-2 font-cond text-[0.98rem] font-semibold text-cielo">
          <IconoUbicacion /> {sede.cancha} · {sede.direccion}
        </p>
        <h3 className="mt-2 text-[1.9rem] leading-[1.05]">{sede.nombre}</h3>
        <span className="absolute inset-x-0 bottom-0 h-1.5 bg-rojo" aria-hidden="true" />
      </header>
      <dl className="flex-1 divide-y divide-malla-200 px-6">
        {grupos.map(({ plan, horarios }) => (
          <div key={plan.id} className="py-4">
            <dt className="font-semibold text-elite">{plan.nombre}</dt>
            {horarios.map((h) => (
              <dd key={h.inicio} className="mt-1 flex flex-wrap items-baseline gap-x-2 text-tinta">
                <span>{capitalizar(textoDias(h.dias))}</span>
                <span className="tabular inline-flex items-center gap-1 font-semibold">
                  <IconoReloj className="self-center text-niebla" width="1em" height="1em" />
                  {hora12(h.inicio)} a {hora12(h.fin)}
                </span>
                {h.referencial && <span className="chip bg-malla text-niebla">Por confirmar</span>}
              </dd>
            ))}
          </div>
        ))}
      </dl>
      {sede.maps_url && (
        <div className="px-6 pb-6 pt-2">
          <a href={sede.maps_url} target="_blank" rel="noopener noreferrer" className="boton boton-linea w-full">
            <IconoUbicacion /> Cómo llegar
          </a>
        </div>
      )}
    </article>
  );
}

export function HorariosSedes({ catalogo }: { catalogo: Catalogo }) {
  const hayReferenciales = catalogo.sedes.some((s) => s.horarios.some((h) => h.referencial));
  return (
    <section id="horarios" className="bg-malla py-16 sm:py-20 lg:py-24" aria-labelledby="titulo-horarios">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 id="titulo-horarios" className="text-[clamp(2.1rem,5vw,3.4rem)] text-elite">Horarios y sedes</h2>
          <p className="mt-3 text-[1.1rem] text-niebla">Entrena cerca de ti. Elige la cancha y el turno que le toca según la edad.</p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {catalogo.sedes.map((s) => (
            <TarjetaSede key={s.id} sede={s} planes={catalogo.planes} />
          ))}
        </div>
        {hayReferenciales && (
          <p className="mt-6 text-[0.98rem] text-niebla">
            Los horarios marcados “Por confirmar” son referenciales. Escríbenos por WhatsApp y te confirmamos el turno.
          </p>
        )}
      </div>
    </section>
  );
}

/* ───────────── Categorías y mensualidad ───────────── */

function dorsal(p: Plan): string {
  if (p.edad_min >= 18) return "+18";
  return `${p.edad_min}–${p.edad_max}`;
}

export function Categorias({ catalogo }: { catalogo: Catalogo }) {
  const { planes, ajustes } = catalogo;
  const hayReferenciales = planes.some((p) => p.referencial) || ajustes.matricula.referencial;
  return (
    <section id="categorias" className="tela-noche sobre-azul py-16 text-white sm:py-20 lg:py-28" aria-labelledby="titulo-categorias">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <h2 id="titulo-categorias" className="text-[clamp(2.1rem,5vw,3.4rem)]">Categorías y mensualidad</h2>
          <p className="text-[1.1rem] text-cielo lg:pb-2">
            Un grupo para cada edad. La mensualidad incluye las clases del mes; la matrícula se paga una sola vez.
          </p>
        </div>

        <ul className="mt-12 border-t border-white/15">
          {planes.map((p) => (
            <li key={p.id} className="grid grid-cols-1 gap-y-3 border-b border-white/15 py-7 sm:grid-cols-[9.5rem_1fr_auto] sm:items-center sm:gap-x-8 lg:grid-cols-[13rem_1fr_auto]">
              <span
                className="font-slab text-[clamp(3.2rem,9vw,5.25rem)] leading-none text-transparent [-webkit-text-stroke:2px_white] tabular"
                aria-hidden="true"
              >
                {dorsal(p)}
              </span>
              <div>
                <h3 className="font-slab text-[1.45rem] leading-tight sm:text-[1.7rem]">{p.nombre}</h3>
                <p className="mt-1 max-w-xl text-cielo">{p.descripcion}</p>
              </div>
              <div className="sm:text-right">
                <p className="font-slab text-[2rem] leading-none tabular sm:text-[2.4rem]">
                  {soles(p.precio)}
                  <span className="ml-1 font-sans text-[1rem] text-cielo">al mes</span>
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.98rem] text-cielo sm:justify-end">
                  {p.clases} clases
                  {p.referencial && <span className="chip bg-white/10 text-white">Precio referencial</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div className="rounded-[var(--radius-panel)] bg-white/[0.06] p-6 ring-1 ring-white/15">
            <p className="font-slab text-[1.5rem]">
              Matrícula {soles(ajustes.matricula.monto)}
              {ajustes.matricula.referencial && <span className="chip ml-3 bg-white/10 align-middle font-sans text-white">Referencial</span>}
            </p>
            <p className="mt-2 text-cielo">Una sola vez, al inscribirte. Se suma a la primera mensualidad.</p>
          </div>
          <div className="p-1">
            <p className="font-semibold">Paga desde tu celular</p>
            <p className="mt-1 text-cielo">
              Yape, Plin o transferencia: entra a <a href="/cuenta" className="enlace">Mi cuenta</a>, sube la captura y la
              revisamos. También puedes pagar en efectivo en la cancha.
            </p>
            {hayReferenciales && <p className="mt-3 text-[0.95rem] text-cielo">Precios referenciales, sujetos a confirmación de la academia.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
