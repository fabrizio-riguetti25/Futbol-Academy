"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { type Catalogo, fechaCorta, fechaLarga, soles } from "@/lib/catalogo";
import { ESTADO_ALUMNO, type Alumno, type EstadoAlumno, type MetodoPago } from "@/lib/tipos";
import { enlaceWhatsAppA } from "@/lib/sitio";
import { descargarExcel } from "@/lib/excel";
import { Aviso, Cargando, ChipEstado, Vacio } from "../ui";
import { RegistrarAlumno } from "../cuenta/RegistrarAlumno";
import { IconoBuscar, IconoDescargar, IconoMas, IconoWhatsApp } from "../iconos";

function mensajeCobro(a: Alumno): string {
  const saludo = `Hola${a.apoderado ? ` ${a.apoderado.split(" ")[0]}` : ""}, te escribimos de Fútbol Élite AQP.`;
  if (a.estado === "por_vencer" && a.vence)
    return `${saludo} La mensualidad de ${a.nombres} vence el ${fechaLarga(a.vence)}. Puedes pagar ${soles(a.plan_precio)} por Yape o Plin desde Mi cuenta. ¡Gracias!`;
  return `${saludo} La mensualidad de ${a.nombres} está pendiente (${soles(a.plan_precio)}). Puedes pagar por Yape o Plin desde Mi cuenta o en efectivo en la cancha. ¡Gracias!`;
}

export function Alumnos({ catalogo }: { catalogo: Catalogo }) {
  const [lista, setLista] = useState<Alumno[] | null>(null);
  const [q, setQ] = useState("");
  const busqueda = useDeferredValue(q);
  const [estado, setEstado] = useState<EstadoAlumno | "">("");
  const [sede, setSede] = useState("");
  const [inscribiendo, setInscribiendo] = useState(false);
  const [cobrando, setCobrando] = useState<Alumno | null>(null);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const { data, error } = await supabase().from("v_alumnos").select("*").order("apellidos").limit(2000);
    if (error) setError(mensajeError(error));
    setLista((data as Alumno[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    return (lista ?? []).filter((a) => {
      if (estado && a.estado !== estado) return false;
      if (sede && a.sede_id !== sede) return false;
      if (!t) return true;
      const texto = `${a.nombres} ${a.apellidos} ${a.codigo} ${a.apoderado ?? ""} ${a.celular_contacto ?? ""}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "");
      return texto.includes(t);
    });
  }, [lista, busqueda, estado, sede]);

  async function alternarActivo(a: Alumno) {
    const { error } = await supabase().from("alumnos").update({ activo: !a.activo }).eq("id", a.id);
    if (error) return setError(mensajeError(error));
    setAviso(`${a.nombres} quedó ${a.activo ? "inactivo" : "activo"}.`);
    cargar();
  }

  function exportar() {
    return descargarExcel(
      `alumnos-futbol-elite-${new Date().toISOString().slice(0, 10)}.xlsx`,
      ["Código", "Nombres", "Apellidos", "Edad", "Categoría", "Sede", "Estado", "Clases restantes", "Vence", "Matrícula", "Apoderado", "Celular"],
      filtrados.map((a) => [
        a.codigo,
        a.nombres,
        a.apellidos,
        a.edad,
        a.plan_nombre,
        a.sede_nombre,
        ESTADO_ALUMNO[a.estado].texto,
        a.clases_restantes,
        a.vence ?? "",
        a.matricula_pagada ? "Pagada" : "Pendiente",
        a.apoderado ?? "",
        a.celular_contacto ?? "",
      ]),
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[1.6rem] text-elite">Alumnos {lista && <span className="font-sans text-[1.1rem] text-niebla">({filtrados.length})</span>}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="boton boton-rojo boton-chico" onClick={() => setInscribiendo((v) => !v)} aria-expanded={inscribiendo}>
            <IconoMas /> Inscribir alumno
          </button>
          <button type="button" className="boton boton-linea boton-chico" onClick={exportar} disabled={!filtrados.length}>
            <IconoDescargar /> Excel
          </button>
        </div>
      </div>

      {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}

      {inscribiendo && (
        <div className="rounded-[var(--radius-panel)] bg-malla p-5 sm:p-6">
          <h3 className="mb-4 text-[1.3rem] text-elite">Inscribir alumno a mano</h3>
          <RegistrarAlumno
            manual
            catalogo={catalogo}
            alTerminar={(n) => {
              setInscribiendo(false);
              setAviso(`${n} quedó inscrito. Registra su pago para activar las clases.`);
              cargar();
            }}
          />
        </div>
      )}

      {cobrando && (
        <PagoPresencial
          alumno={cobrando}
          alCerrar={() => setCobrando(null)}
          alTerminar={(t) => {
            setCobrando(null);
            setAviso(t);
            cargar();
          }}
        />
      )}

      <div className="campo grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="relative">
          <label htmlFor="buscar-alumno" className="sr-only">Buscar alumno</label>
          <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-niebla" />
          <input
            id="buscar-alumno"
            type="search"
            className="entrada !pl-10"
            placeholder="Buscar por nombre, código o celular"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="f-estado" className="sr-only">Filtrar por estado</label>
          <select id="f-estado" className="entrada" value={estado} onChange={(e) => setEstado(e.target.value as EstadoAlumno | "")}>
            <option value="">Todos los estados</option>
            {Object.entries(ESTADO_ALUMNO).map(([k, v]) => (
              <option key={k} value={k}>{v.texto}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-sede" className="sr-only">Filtrar por sede</label>
          <select id="f-sede" className="entrada" value={sede} onChange={(e) => setSede(e.target.value)}>
            <option value="">Todas las sedes</option>
            {catalogo.sedes.map((s) => (
              <option key={s.id} value={s.id}>{s.nombre}</option>
            ))}
          </select>
        </div>
      </div>

      {lista === null ? (
        <Cargando />
      ) : filtrados.length === 0 ? (
        <Vacio titulo={lista.length ? "Ningún alumno coincide con la búsqueda" : "Aún no hay alumnos"}>
          {lista.length ? "Prueba con otro nombre o quita los filtros." : "Inscribe al primero con el botón “Inscribir alumno”."}
        </Vacio>
      ) : (
        <ul className="divide-y divide-malla-200 overflow-hidden rounded-[var(--radius-panel)] bg-white ring-1 ring-malla-200">
          {filtrados.map((a) => (
            <li key={a.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[1.6fr_1fr_auto] lg:items-center">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {a.nombres} {a.apellidos} <ChipEstado estado={a.estado} />
                </p>
                <p className="text-[0.95rem] text-niebla">
                  {a.plan_nombre} · {a.sede_nombre} · <span className="tabular">{a.codigo}</span>
                </p>
                <p className="text-[0.95rem] text-niebla">
                  {a.apoderado ?? "Sin apoderado"}
                  {a.celular_contacto ? ` · ${a.celular_contacto}` : ""}
                </p>
              </div>
              <p className="text-[0.95rem] tabular">
                <span className="font-semibold">{a.clases_restantes}</span> {a.clases_restantes === 1 ? "clase" : "clases"} · vence {fechaCorta(a.vence)}
                <span className="block text-niebla">Matrícula {a.matricula_pagada ? "pagada" : "pendiente"}</span>
              </p>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                {a.activo && (
                  <button type="button" className="boton boton-azul boton-chico" onClick={() => setCobrando(a)}>
                    Pago en efectivo
                  </button>
                )}
                {a.celular_contacto && (a.estado === "por_vencer" || a.estado === "sin_mensualidad") && (
                  <a
                    href={enlaceWhatsAppA(a.celular_contacto, mensajeCobro(a))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="boton boton-verde boton-chico"
                  >
                    <IconoWhatsApp /> Cobrar
                  </a>
                )}
                <button type="button" className="boton boton-linea boton-chico" onClick={() => alternarActivo(a)}>
                  {a.activo ? "Desactivar" : "Activar"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PagoPresencial({ alumno, alCerrar, alTerminar }: { alumno: Alumno; alCerrar: () => void; alTerminar: (t: string) => void }) {
  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [matricula, setMatricula] = useState(!alumno.matricula_pagada);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    const { data, error } = await supabase().rpc("registrar_pago_presencial", {
      p_alumno: alumno.id,
      p_metodo: metodo,
      p_incluir_matricula: matricula,
    });
    setOcupado(false);
    if (error) return setError(mensajeError(error));
    alTerminar(`Pago de ${alumno.nombres} registrado: ${soles(Number(data.monto))}. Mensualidad activa hasta el ${fechaCorta(data.periodo_fin)}.`);
  }

  return (
    <form onSubmit={registrar} className="campo rounded-[var(--radius-panel)] border-2 border-elite bg-white p-5 sm:p-6" aria-label={`Registrar pago de ${alumno.nombres}`}>
      <h3 className="text-[1.3rem] text-elite">Pago en la cancha · {alumno.nombres} {alumno.apellidos}</h3>
      <p className="mt-1 text-niebla">
        {alumno.plan_nombre}: {soles(alumno.plan_precio)} por {alumno.plan_clases} clases.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pp-metodo">Método</label>
          <select id="pp-metodo" className="entrada" value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPago)}>
            <option value="efectivo">Efectivo</option>
            <option value="yape">Yape</option>
            <option value="plin">Plin</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-3 self-end pb-3 font-sans font-normal">
          <input type="checkbox" className="size-5 accent-[var(--color-elite)]" checked={matricula} onChange={(e) => setMatricula(e.target.checked)} />
          Incluye matrícula
        </label>
      </div>
      {error && <Aviso tipo="error" className="mt-4">{error}</Aviso>}
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="boton boton-rojo" disabled={ocupado}>{ocupado ? "Registrando…" : "Registrar pago"}</button>
        <button type="button" className="boton boton-linea" onClick={alCerrar}>Cancelar</button>
      </div>
    </form>
  );
}
