"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { type Catalogo, fechaCorta, hoyLima, sedeDelMomento } from "@/lib/catalogo";
import { Escaner } from "../Escaner";
import { Aviso, Cargando, Vacio } from "../ui";
import { IconoCheck, IconoX } from "../iconos";

type Resultado = {
  valida: boolean;
  repetida?: boolean;
  motivo: string | null;
  alumno?: string;
  clases_restantes?: number;
  vence?: string | null;
};

type FilaAsistencia = {
  id: string;
  valida: boolean;
  motivo: string | null;
  registrado_en: string;
  sede_id: string;
  alumnos: { nombres: string; apellidos: string; codigo: string } | null;
};

export function Asistencia({ catalogo }: { catalogo: Catalogo }) {
  const [sede, setSede] = useState("");
  const [codigo, setCodigo] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [hoy, setHoy] = useState<FilaAsistencia[] | null>(null);

  useEffect(() => {
    // La sede se elige sola según el día y la hora
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!sede) setSede(sedeDelMomento(catalogo.sedes) ?? catalogo.sedes[0]?.id ?? "");
  }, [catalogo.sedes, sede]);

  const cargarHoy = useCallback(async () => {
    const { data, error } = await supabase()
      .from("asistencias")
      .select("id,valida,motivo,registrado_en,sede_id,alumnos(nombres,apellidos,codigo)")
      .eq("fecha", hoyLima())
      .order("registrado_en", { ascending: false })
      .limit(300);
    if (error) setError(mensajeError(error));
    setHoy((data as unknown as FilaAsistencia[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarHoy();
  }, [cargarHoy]);

  const registrar = useCallback(
    async (texto: string) => {
      if (!sede) return setError("Elige la sede.");
      setOcupado(true);
      setError("");
      const { data, error } = await supabase().rpc("registrar_asistencia", { p_codigo: texto, p_sede: sede });
      setOcupado(false);
      if (error) {
        setError(mensajeError(error));
        return;
      }
      const r = data as Resultado;
      setResultado(r);
      try {
        navigator.vibrate?.(r.valida ? 120 : [80, 60, 80, 60, 80]);
      } catch {
        /* sin vibración */
      }
      setCodigo("");
      cargarHoy();
    },
    [sede, cargarHoy],
  );

  const validasHoy = (hoy ?? []).filter((f) => f.valida).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <div className="grid content-start gap-5">
        <div className="campo">
          <label htmlFor="as-sede">Sede</label>
          <select id="as-sede" className="entrada" value={sede} onChange={(e) => setSede(e.target.value)}>
            {catalogo.sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} · {s.cancha}
              </option>
            ))}
          </select>
          <p className="ayuda">Se elige sola según el día y la hora. Cámbiala si hace falta.</p>
        </div>

        <Escaner alLeer={registrar} pausado={ocupado} />

        <form
          className="campo grid grid-cols-[1fr_auto] items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (codigo.trim()) registrar(codigo);
          }}
        >
          <div>
            <label htmlFor="as-codigo">O escribe el código del carnet</label>
            <input
              id="as-codigo"
              className="entrada uppercase tabular"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="FE-XXXXXXXX"
              maxLength={12}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
          </div>
          <button className="boton boton-azul" disabled={ocupado || !codigo.trim()}>
            Marcar
          </button>
        </form>

        <div aria-live="assertive">
          {resultado && (
            <div
              className={`rounded-[var(--radius-panel)] p-5 text-white ${resultado.valida ? "bg-cesped" : resultado.repetida ? "bg-ambar" : "bg-rojo-700"}`}
            >
              <p className="flex items-center gap-3 font-slab text-[1.6rem] leading-tight">
                {resultado.valida ? <IconoCheck width={30} height={30} /> : <IconoX width={30} height={30} />}
                {resultado.valida ? "Asistencia válida" : resultado.repetida ? "Ya marcó hoy" : "No válida"}
              </p>
              {resultado.alumno && <p className="mt-2 text-[1.2rem] font-semibold">{resultado.alumno}</p>}
              {resultado.motivo && <p className="mt-1">{resultado.motivo}</p>}
              {typeof resultado.clases_restantes === "number" && (
                <p className="mt-2 tabular">
                  Le quedan <strong>{resultado.clases_restantes}</strong> clases · vence {fechaCorta(resultado.vence)}
                </p>
              )}
            </div>
          )}
          {error && <Aviso tipo="error">{error}</Aviso>}
        </div>
      </div>

      <section aria-labelledby="as-hoy">
        <h2 id="as-hoy" className="text-[1.5rem] text-elite">
          Hoy <span className="font-sans text-[1.05rem] text-niebla">({validasHoy} {validasHoy === 1 ? "válida" : "válidas"})</span>
        </h2>
        <div className="mt-4">
          {hoy === null ? (
            <Cargando />
          ) : hoy.length === 0 ? (
            <Vacio titulo="Aún no hay asistencias hoy">Escanea el primer carnet para empezar.</Vacio>
          ) : (
            <ul className="divide-y divide-malla-200 overflow-hidden rounded-[var(--radius-panel)] bg-white ring-1 ring-malla-200">
              {hoy.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-white ${f.valida ? "bg-cesped" : "bg-rojo-700"}`} aria-label={f.valida ? "Válida" : "No válida"}>
                    {f.valida ? <IconoCheck width={16} height={16} /> : <IconoX width={16} height={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{f.alumnos ? `${f.alumnos.nombres} ${f.alumnos.apellidos}` : "—"}</p>
                    <p className="text-[0.92rem] text-niebla">
                      {catalogo.sedes.find((s) => s.id === f.sede_id)?.nombre ?? f.sede_id}
                      {f.motivo ? ` · ${f.motivo}` : ""}
                    </p>
                  </div>
                  <time className="text-[0.95rem] text-niebla tabular" dateTime={f.registrado_en}>
                    {new Date(f.registrado_en).toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", timeZone: "America/Lima" })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
