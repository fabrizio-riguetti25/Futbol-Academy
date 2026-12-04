"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { fechaCorta, soles } from "@/lib/catalogo";
import { METODO, type Pago } from "@/lib/tipos";
import { descargarExcel } from "@/lib/excel";
import { Aviso, Cargando, ChipPago, Vacio } from "../ui";
import { IconoCheck, IconoDescargar, IconoX } from "../iconos";

const CAMPOS =
  "id,alumno_id,plan_id,mensualidad,matricula,monto,metodo,captura_path,estado,motivo_rechazo,presencial,periodo_inicio,periodo_fin,creado_en,revisado_en,alumnos(nombres,apellidos,codigo)";

export function Pagos() {
  const [pendientes, setPendientes] = useState<Pago[] | null>(null);
  const [revisados, setRevisados] = useState<Pago[] | null>(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    const sb = supabase();
    const [p, r] = await Promise.all([
      sb.from("pagos").select(CAMPOS).eq("estado", "revision").order("creado_en"),
      sb.from("pagos").select(CAMPOS).neq("estado", "revision").order("revisado_en", { ascending: false }).limit(15),
    ]);
    if (p.error || r.error) setError(mensajeError(p.error || r.error));
    setPendientes((p.data as unknown as Pago[]) ?? []);
    setRevisados((r.data as unknown as Pago[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  async function exportar() {
    const { data, error } = await supabase().from("pagos").select(CAMPOS).order("creado_en", { ascending: false }).limit(5000);
    if (error) return setError(mensajeError(error));
    const filas = (data as unknown as Pago[]).map((p) => [
      fechaCorta(p.creado_en),
      p.alumnos ? `${p.alumnos.nombres} ${p.alumnos.apellidos}` : "",
      p.alumnos?.codigo ?? "",
      p.plan_id,
      Number(p.mensualidad),
      Number(p.matricula),
      Number(p.monto),
      METODO[p.metodo],
      p.estado,
      p.presencial ? "Sí" : "No",
      p.periodo_inicio ?? "",
      p.periodo_fin ?? "",
      p.motivo_rechazo ?? "",
    ]);
    await descargarExcel(
      `pagos-futbol-elite-${new Date().toISOString().slice(0, 10)}.xlsx`,
      ["Fecha", "Alumno", "Código", "Plan", "Mensualidad", "Matrícula", "Total", "Método", "Estado", "Presencial", "Desde", "Hasta", "Motivo de rechazo"],
      filas,
    );
  }

  return (
    <div className="grid gap-10">
      <section aria-labelledby="p-pend">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="p-pend" className="text-[1.6rem] text-elite">Por revisar</h2>
          <button type="button" className="boton boton-linea boton-chico" onClick={exportar}>
            <IconoDescargar /> Descargar Excel
          </button>
        </div>
        {aviso && <Aviso tipo="exito" className="mt-4">{aviso}</Aviso>}
        {error && <Aviso tipo="error" className="mt-4">{error}</Aviso>}
        <div className="mt-4">
          {pendientes === null ? (
            <Cargando />
          ) : pendientes.length === 0 ? (
            <Vacio titulo="No hay pagos por revisar">Cuando una familia suba una captura aparecerá aquí.</Vacio>
          ) : (
            <ul className="grid gap-4">
              {pendientes.map((p) => (
                <FilaPendiente
                  key={p.id}
                  pago={p}
                  alCambiar={(t) => {
                    setAviso(t);
                    setError("");
                    cargar();
                  }}
                  alError={setError}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="p-rev">
        <h2 id="p-rev" className="text-[1.6rem] text-elite">Últimos revisados</h2>
        <div className="mt-4">
          {revisados === null ? (
            <Cargando />
          ) : revisados.length === 0 ? (
            <Vacio titulo="Aún no hay pagos revisados" />
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-panel)] bg-white ring-1 ring-malla-200">
              <table className="w-full min-w-[40rem] text-left">
                <thead className="border-b border-malla-200 font-cond text-[0.95rem] text-niebla">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Alumno</th>
                    <th className="px-4 py-3 font-semibold">Revisado</th>
                    <th className="px-4 py-3 font-semibold">Método</th>
                    <th className="px-4 py-3 text-right font-semibold">Monto</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-malla-200">
                  {revisados.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        {p.alumnos ? `${p.alumnos.nombres} ${p.alumnos.apellidos}` : "—"}
                        {p.motivo_rechazo && <span className="block text-[0.9rem] text-niebla">{p.motivo_rechazo}</span>}
                      </td>
                      <td className="px-4 py-3 tabular">{fechaCorta(p.revisado_en)}</td>
                      <td className="px-4 py-3">{METODO[p.metodo]}{p.presencial ? " (en cancha)" : ""}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular">{soles(Number(p.monto))}</td>
                      <td className="px-4 py-3"><ChipPago estado={p.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function FilaPendiente({ pago, alCambiar, alError }: { pago: Pago; alCambiar: (t: string) => void; alError: (t: string) => void }) {
  const [captura, setCaptura] = useState<string | null>(null);
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const nombre = pago.alumnos ? `${pago.alumnos.nombres} ${pago.alumnos.apellidos}` : "Alumno";

  async function verCaptura() {
    if (!pago.captura_path) return;
    // Enlace privado que vence en 15 minutos
    const { data, error } = await supabase().storage.from("capturas").createSignedUrl(pago.captura_path, 900);
    if (error) return alError(mensajeError(error));
    setCaptura(data.signedUrl);
  }

  async function aprobar() {
    setOcupado(true);
    const { error } = await supabase().rpc("aprobar_pago", { p_pago: pago.id });
    setOcupado(false);
    if (error) return alError(mensajeError(error));
    alCambiar(`Pago de ${nombre} aprobado. Su mensualidad quedó activa.`);
  }

  async function rechazar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    const { error } = await supabase().rpc("rechazar_pago", { p_pago: pago.id, p_motivo: motivo });
    setOcupado(false);
    if (error) return alError(mensajeError(error));
    alCambiar(`Pago de ${nombre} rechazado.`);
  }

  return (
    <li className="rounded-[var(--radius-panel)] bg-white p-5 ring-1 ring-malla-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[1.15rem] font-semibold">{nombre}</p>
          <p className="text-niebla tabular">
            {METODO[pago.metodo]} · {fechaCorta(pago.creado_en)}
            {Number(pago.matricula) > 0 ? " · Incluye matrícula" : ""}
          </p>
        </div>
        <p className="font-slab text-[1.6rem] leading-none text-elite tabular">{soles(Number(pago.monto))}</p>
      </div>

      {captura ? (
        <a href={captura} target="_blank" rel="noopener noreferrer" className="mt-4 block w-fit">
          <img src={captura} alt={`Captura del pago de ${nombre}`} className="max-h-[28rem] rounded-lg ring-1 ring-malla-200" />
        </a>
      ) : null}

      {rechazando ? (
        <form onSubmit={rechazar} className="campo mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div>
            <label htmlFor={`m-${pago.id}`}>Motivo (lo verá la familia)</label>
            <input id={`m-${pago.id}`} className="entrada" maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: el monto no coincide" autoFocus />
          </div>
          <button className="boton boton-rojo" disabled={ocupado || motivo.trim().length < 4}>Rechazar pago</button>
          <button type="button" className="boton boton-linea" onClick={() => setRechazando(false)}>Cancelar</button>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {!captura && pago.captura_path && (
            <button type="button" className="boton boton-linea boton-chico" onClick={verCaptura}>Ver captura</button>
          )}
          <button type="button" className="boton boton-verde boton-chico" onClick={aprobar} disabled={ocupado}>
            <IconoCheck /> Aprobar
          </button>
          <button type="button" className="boton boton-linea boton-chico !text-rojo-700" onClick={() => setRechazando(true)} disabled={ocupado}>
            <IconoX /> Rechazar
          </button>
        </div>
      )}
    </li>
  );
}
