"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { soles } from "@/lib/catalogo";
import { Aviso, Cargando } from "../ui";
import { IconoQR } from "../iconos";
import type { IdPestana } from "./Panel";

type Datos = {
  al_dia: number;
  por_vencer: number;
  sin_mensualidad: number;
  pagos_por_revisar: number;
  ingresos_mensualidades: number;
  ingresos_ventas: number;
  asistencias_hoy: number;
  clases_prueba_nuevas: number;
};

export function Resumen({ ir }: { ir: (t: IdPestana) => void }) {
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase()
      .rpc("resumen_panel")
      .then(({ data, error }) => (error ? setError(mensajeError(error)) : setD(data as Datos)));
  }, []);

  if (error) return <Aviso tipo="error">{error}</Aviso>;
  if (!d) return <Cargando />;

  const ingresos = Number(d.ingresos_mensualidades) + Number(d.ingresos_ventas);

  return (
    <div className="grid gap-8">
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="boton boton-rojo" onClick={() => ir("asistencia")}>
          <IconoQR /> Tomar asistencia
        </button>
        <button type="button" className="boton boton-azul" onClick={() => ir("pagos")}>
          Revisar pagos{d.pagos_por_revisar ? ` (${d.pagos_por_revisar})` : ""}
        </button>
      </div>

      <section aria-labelledby="r-alumnos">
        <h2 id="r-alumnos" className="text-[1.5rem] text-elite">Alumnos</h2>
        <ul className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-panel)] bg-malla-200 ring-1 ring-malla-200 sm:grid-cols-3">
          <Dato titulo="Al día" valor={d.al_dia} color="text-[#145c33]" onClick={() => ir("alumnos")} />
          <Dato titulo="Por vencer (5 días)" valor={d.por_vencer} color="text-[#7a4300]" onClick={() => ir("alumnos")} />
          <Dato titulo="Sin mensualidad" valor={d.sin_mensualidad} color="text-[#9c1527]" onClick={() => ir("alumnos")} />
        </ul>
      </section>

      <section aria-labelledby="r-hoy" className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="tela sobre-azul rounded-[var(--radius-panel)] p-6 text-white">
          <h2 id="r-hoy" className="font-cond text-[1.05rem] font-bold text-cielo">Ingresos del mes</h2>
          <p className="mt-2 font-slab text-[clamp(2.4rem,6vw,3.6rem)] leading-none tabular">{soles(ingresos)}</p>
          <p className="mt-3 text-cielo tabular">
            Mensualidades {soles(Number(d.ingresos_mensualidades))} · Ventas {soles(Number(d.ingresos_ventas))}
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-panel)] bg-malla-200 ring-1 ring-malla-200 sm:grid-cols-3 lg:grid-cols-1">
          <Dato titulo="Pagos por revisar" valor={d.pagos_por_revisar} onClick={() => ir("pagos")} />
          <Dato titulo="Asistencias de hoy" valor={d.asistencias_hoy} onClick={() => ir("asistencia")} />
          <Dato titulo="Clases de prueba nuevas" valor={d.clases_prueba_nuevas} onClick={() => ir("pruebas")} />
        </ul>
      </section>
    </div>
  );
}

function Dato({ titulo, valor, color = "text-elite", onClick }: { titulo: string; valor: number; color?: string; onClick?: () => void }) {
  return (
    <li className="bg-white">
      <button type="button" onClick={onClick} className="flex h-full w-full items-baseline justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-malla/60">
        <span className="text-niebla">{titulo}</span>
        <span className={`font-slab text-[2rem] leading-none tabular ${color}`}>{valor}</span>
      </button>
    </li>
  );
}
