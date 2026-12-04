"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { type Catalogo, fechaCorta, fechaLarga } from "@/lib/catalogo";
import { enlaceWhatsAppA } from "@/lib/sitio";
import { descargarExcel } from "@/lib/excel";
import { Aviso, Cargando, Vacio } from "../ui";
import { IconoDescargar, IconoWhatsApp } from "../iconos";

type Prueba = {
  id: string;
  nombre: string;
  edad: number;
  celular: string;
  correo: string | null;
  sede_id: string;
  turno: string;
  fecha: string | null;
  estado: "nueva" | "contactada" | "asistio" | "inscrito" | "descartada";
  creado_en: string;
};

const ESTADOS: Record<Prueba["estado"], string> = {
  nueva: "Nueva",
  contactada: "Contactada",
  asistio: "Asistió",
  inscrito: "Se inscribió",
  descartada: "Descartada",
};

export function Pruebas({ catalogo }: { catalogo: Catalogo }) {
  const [lista, setLista] = useState<Prueba[] | null>(null);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const { data, error } = await supabase().from("clases_prueba").select("*").order("creado_en", { ascending: false }).limit(300);
    if (error) setError(mensajeError(error));
    setLista((data as Prueba[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  async function cambiarEstado(p: Prueba, estado: Prueba["estado"]) {
    setLista((l) => l?.map((x) => (x.id === p.id ? { ...x, estado } : x)) ?? null);
    const { error } = await supabase().from("clases_prueba").update({ estado }).eq("id", p.id);
    if (error) {
      setError(mensajeError(error));
      cargar();
    }
  }

  function mensaje(p: Prueba) {
    const sede = catalogo.sedes.find((s) => s.id === p.sede_id);
    return `Hola, te escribimos de Fútbol Élite AQP por la clase de prueba gratis de ${p.nombre}${
      sede ? ` en ${sede.cancha} (${sede.nombre})` : ""
    }${p.fecha ? ` el ${fechaLarga(p.fecha)}` : ""}. Turno: ${p.turno}. ¿Te confirmamos?`;
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[1.6rem] text-elite">Clases de prueba</h2>
        <button
          type="button"
          className="boton boton-linea boton-chico"
          disabled={!lista?.length}
          onClick={() =>
            descargarExcel(
              `clases-de-prueba-${new Date().toISOString().slice(0, 10)}.xlsx`,
              ["Fecha de solicitud", "Alumno", "Edad", "Celular", "Correo", "Sede", "Turno", "Día elegido", "Estado"],
              (lista ?? []).map((p) => [
                fechaCorta(p.creado_en),
                p.nombre,
                p.edad,
                p.celular,
                p.correo ?? "",
                catalogo.sedes.find((s) => s.id === p.sede_id)?.nombre ?? p.sede_id,
                p.turno,
                p.fecha ?? "",
                ESTADOS[p.estado],
              ]),
            )
          }
        >
          <IconoDescargar /> Excel
        </button>
      </div>
      {error && <Aviso tipo="error">{error}</Aviso>}
      {lista === null ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio titulo="Todavía no hay solicitudes">Las solicitudes del formulario de la página aparecerán aquí.</Vacio>
      ) : (
        <ul className="divide-y divide-malla-200 overflow-hidden rounded-[var(--radius-panel)] bg-white ring-1 ring-malla-200">
          {lista.map((p) => (
            <li key={p.id} className={`grid gap-3 px-5 py-4 md:grid-cols-[1.5fr_auto_auto] md:items-center ${p.estado === "nueva" ? "bg-[#fffaf0]" : ""}`}>
              <div className="min-w-0">
                <p className="font-semibold">
                  {p.nombre} <span className="font-normal text-niebla">· {p.edad} años</span>
                </p>
                <p className="text-[0.95rem] text-niebla">
                  {catalogo.sedes.find((s) => s.id === p.sede_id)?.nombre ?? p.sede_id} · {p.turno}
                </p>
                <p className="text-[0.95rem] text-niebla tabular">
                  {p.fecha ? `Viene el ${fechaLarga(p.fecha).toLowerCase()}` : "Sin fecha elegida"} · pidió el {fechaCorta(p.creado_en)} · {p.celular}
                </p>
              </div>
              <div className="campo">
                <label htmlFor={`pe-${p.id}`} className="sr-only">Estado de {p.nombre}</label>
                <select id={`pe-${p.id}`} className="entrada !min-h-10 !py-1.5" value={p.estado} onChange={(e) => cambiarEstado(p, e.target.value as Prueba["estado"])}>
                  {Object.entries(ESTADOS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <a
                href={enlaceWhatsAppA(p.celular, mensaje(p))}
                target="_blank"
                rel="noopener noreferrer"
                className="boton boton-verde boton-chico"
                onClick={() => p.estado === "nueva" && cambiarEstado(p, "contactada")}
              >
                <IconoWhatsApp /> Escribir
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
