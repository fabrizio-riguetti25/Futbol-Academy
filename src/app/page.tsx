import { Cabecera } from "@/components/Cabecera";
import { Pie } from "@/components/Pie";
import { Barras } from "@/components/Escudo";
import { AsiEntrenamos, Categorias, HorariosSedes, Portada } from "@/components/inicio/Secciones";
import { FormularioPrueba } from "@/components/inicio/FormularioPrueba";
import { CtaFija } from "@/components/inicio/CtaFija";
import { IconoWhatsApp } from "@/components/iconos";
import { obtenerCatalogo } from "@/lib/catalogo-servidor";
import { datosEstructurados } from "@/lib/seo";
import { SITIO, enlaceWhatsApp } from "@/lib/sitio";

export default async function Inicio() {
  const catalogo = await obtenerCatalogo();
  return (
    <>
      <a href="#contenido" className="salto">Saltar al contenido</a>
      <Cabecera />
      <main id="contenido" tabIndex={-1} className="outline-none">
        <Portada />
        <AsiEntrenamos />
        <HorariosSedes catalogo={catalogo} />
        <Categorias catalogo={catalogo} />

        <section id="clase-gratis" className="bg-malla py-16 sm:py-20 lg:py-28" aria-labelledby="titulo-clase">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
            <div className="lg:pt-4">
              <Barras animar />
              <h2 id="titulo-clase" className="mt-4 text-[clamp(2.3rem,5.4vw,3.8rem)] text-elite">Tu primera clase es gratis</h2>
              <p className="mt-4 max-w-md text-[1.12rem] text-niebla">
                Ven a probar sin compromiso. Te mostramos el turno que le toca según la edad y la sede.
              </p>
              <ol className="mt-8 space-y-5">
                {[
                  ["Llena el formulario", "Nombre, edad, celular y la sede más cerca de ti."],
                  ["Confirma por WhatsApp", "Se abre WhatsApp con el mensaje listo. Te respondemos con los detalles."],
                  ["Ven a entrenar", "Ropa deportiva, zapatillas o chimpunes para grass sintético y agua."],
                ].map(([t, d], i) => (
                  <li key={t} className="grid grid-cols-[2.75rem_1fr] gap-4">
                    <span className="grid size-11 place-items-center rounded-full bg-elite font-slab text-xl text-white" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-tinta">{t}</p>
                      <p className="text-niebla">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-8 text-niebla">
                ¿Prefieres escribir directo?{" "}
                <a
                  className="inline-flex items-center gap-1.5 font-semibold text-elite underline underline-offset-4 hover:text-rojo-700"
                  href={enlaceWhatsApp("Hola, quiero agendar una clase de prueba gratis en Fútbol Élite AQP.")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconoWhatsApp /> {SITIO.whatsappVisible}
                </a>
              </p>
            </div>
            <FormularioPrueba catalogo={catalogo} />
          </div>
        </section>
      </main>
      <Pie sedes={catalogo.sedes} />
      <CtaFija />
      <script
        type="application/ld+json"
        // JSON generado por nosotros; se escapa "<" para que nunca cierre la etiqueta.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados(catalogo)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
