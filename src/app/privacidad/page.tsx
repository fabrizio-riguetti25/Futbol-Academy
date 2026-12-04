import type { Metadata } from "next";
import { Cabecera } from "@/components/Cabecera";
import { Pie } from "@/components/Pie";
import { obtenerCatalogo } from "@/lib/catalogo-servidor";
import { soles } from "@/lib/catalogo";
import { SITIO } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Privacidad y condiciones",
  description: "Condiciones de pago y tratamiento de datos personales de Fútbol Élite AQP, conforme a la Ley N.° 29733.",
  alternates: { canonical: "/privacidad" },
};

const INDICE = [
  ["condiciones", "Condiciones de pago"],
  ["datos", "Qué datos guardamos"],
  ["menores", "Datos de menores, fotos y videos"],
  ["uso", "Para qué usamos los datos"],
  ["derechos", "Tus derechos"],
  ["responsable", "Responsable"],
] as const;

export default async function Privacidad() {
  const c = await obtenerCatalogo();
  const { empresa, matricula } = c.ajustes;
  return (
    <>
      <a href="#contenido" className="salto">Saltar al contenido</a>
      <Cabecera simple />
      <main id="contenido" tabIndex={-1} className="outline-none">
        <div className="tela sobre-azul text-white">
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
            <h1 className="text-[clamp(2.3rem,6vw,3.8rem)]">Privacidad y condiciones</h1>
            <p className="mt-4 max-w-2xl text-[1.1rem] text-cielo">
              Cómo cobramos, qué datos guardamos y cómo los cuidamos, conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su
              reglamento.
            </p>
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[14rem_1fr] lg:py-16">
          <nav aria-label="En esta página" className="lg:sticky lg:top-28 lg:self-start">
            <p className="font-cond font-bold text-tinta">En esta página</p>
            <ul className="mt-3 grid gap-1.5">
              {INDICE.map(([id, t]) => (
                <li key={id}>
                  <a href={`#${id}`} className="text-elite underline-offset-4 hover:underline">{t}</a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="max-w-[68ch] text-[1.05rem] leading-[1.7] [&_h2]:mt-12 [&_h2]:scroll-mt-28 [&_h2]:text-[1.8rem] [&_h2]:text-elite [&_h2:first-child]:mt-0 [&_h3]:mt-6 [&_h3]:font-sans [&_h3]:text-[1.15rem] [&_h3]:font-bold [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
            <h2 id="condiciones">Condiciones de pago</h2>
            <ul>
              <li><strong>Por adelantado.</strong> La mensualidad se paga antes de usar las clases del mes.</li>
              <li><strong>Matrícula.</strong> Pago único de {soles(matricula.monto)}{matricula.referencial ? " (monto referencial)" : ""}, al inscribir al alumno. Se suma a la primera mensualidad.</li>
              <li><strong>Mensualidad.</strong> Cubre las clases indicadas en el plan durante un mes desde la activación. Las clases no usadas no se acumulan al mes siguiente, salvo que renueves antes de vencer.</li>
              <li><strong>Formas de pago.</strong> Yape, Plin o transferencia subiendo la captura en Mi cuenta, o efectivo en la cancha. Un pago con captura queda “en revisión” hasta que el personal lo confirma.</li>
              <li><strong>Sin devoluciones.</strong> Los pagos de mensualidad, matrícula y productos no son reembolsables.</li>
              <li><strong>Precios y horarios.</strong> Los publicados en la web pueden ser referenciales y cambiar; la academia avisará cualquier cambio antes del siguiente pago.</li>
              <li><strong>Clase de prueba.</strong> La primera clase es gratis y no obliga a inscribirse.</li>
            </ul>

            <h2 id="datos">Qué datos guardamos</h2>
            <h3>Del padre, madre o apoderado</h3>
            <p>Nombres, apellidos, correo, celular y, si lo das, DNI. La contraseña la guarda nuestro proveedor de cuentas en forma cifrada; nosotros no podemos verla.</p>
            <h3>Del alumno</h3>
            <p>Nombres, apellidos, fecha de nacimiento, sede, categoría, código del carnet, clases restantes y fecha de vencimiento.</p>
            <h3>De los pagos</h3>
            <p>Monto, método, fecha, estado y la captura que subes. Las capturas se guardan en un almacenamiento privado: solo tú y el personal pueden verlas, mediante enlaces que vencen a los 15 minutos.</p>
            <h3>De la asistencia</h3>
            <p>Fecha, hora y sede de cada clase en la que se escanea el carnet, y quién la registró.</p>
            <h3>De la clase de prueba</h3>
            <p>Nombre y edad del alumno, celular, sede, turno, día elegido y, si lo das, correo para recordarte la clase.</p>

            <h2 id="menores">Datos de menores, fotos y videos</h2>
            <ul>
              <li>Los datos de menores de edad los registra su padre, madre o apoderado, que da el consentimiento al crear la cuenta.</li>
              <li>Pedimos solo lo necesario para la formación deportiva y el control de pagos y asistencia.</li>
              <li>Podemos tomar fotos y videos de los entrenamientos para nuestras redes. Si no quieres que tu hijo o hija aparezca, avísanos por WhatsApp y no lo publicaremos; si ya se publicó, lo retiramos.</li>
              <li>Nunca publicamos datos personales de menores (nombre completo, colegio, dirección) junto a sus fotos.</li>
            </ul>

            <h2 id="uso">Para qué usamos los datos</h2>
            <ul>
              <li>Gestionar la inscripción, los pagos, la asistencia y el carnet.</li>
              <li>Contactarte por WhatsApp o correo sobre clases, pagos y avisos de la academia.</li>
              <li>No vendemos ni compartimos tus datos con terceros, salvo los proveedores que hacen funcionar el sistema (alojamiento web y base de datos) o cuando la ley lo exija.</li>
              <li>Guardamos los datos mientras el alumno esté inscrito y hasta 2 años después, para consultas de pagos; luego los eliminamos o anonimizamos.</li>
            </ul>

            <h2 id="derechos">Tus derechos</h2>
            <p>
              Puedes pedir en cualquier momento acceso, rectificación, cancelación u oposición sobre tus datos y los de tu hijo o hija (derechos ARCO).
              Muchos datos los puedes corregir tú mismo en Mi cuenta; para lo demás, escríbenos por WhatsApp al {SITIO.whatsappVisible}. Respondemos
              dentro de los plazos de ley. Si no estás de acuerdo con la respuesta, puedes acudir a la Autoridad Nacional de Protección de Datos
              Personales del Ministerio de Justicia y Derechos Humanos.
            </p>

            <h2 id="responsable">Responsable</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
              <dt className="font-semibold">Nombre comercial</dt>
              <dd>Fútbol Élite AQP</dd>
              <dt className="font-semibold">Razón social</dt>
              <dd>{empresa.razon_social}</dd>
              <dt className="font-semibold">RUC</dt>
              <dd>{empresa.ruc}</dd>
              <dt className="font-semibold">Contacto</dt>
              <dd>WhatsApp {SITIO.whatsappVisible} · Arequipa, Perú</dd>
            </dl>
            {empresa.referencial && <p className="text-niebla">La razón social y el RUC son referenciales hasta que la academia los confirme.</p>}
            <p className="text-niebla">Última actualización: diciembre de 2026.</p>
          </article>
        </div>
      </main>
      <Pie sedes={c.sedes} />
    </>
  );
}
