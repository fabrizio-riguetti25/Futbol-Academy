"use client";

import { useId, useMemo, useState } from "react";
import { type Catalogo, edadDesde, hoyLima, planesParaEdad, turnosPara } from "@/lib/catalogo";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { celularValido, limpiarCelular } from "@/lib/validar";
import { Aviso } from "../ui";

/** Registro de un alumno. Para padres usa su cuenta; el personal puede indicar el apoderado a mano. */
export function RegistrarAlumno({
  catalogo,
  alTerminar,
  manual = false,
}: {
  catalogo: Catalogo;
  alTerminar: (nombre: string) => void;
  manual?: boolean;
}) {
  const id = useId();
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [nacimiento, setNacimiento] = useState("");
  const [sedeId, setSedeId] = useState("");
  const [arquero, setArquero] = useState(false);
  const [apoNombre, setApoNombre] = useState("");
  const [apoCelular, setApoCelular] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const edad = /^\d{4}-\d{2}-\d{2}$/.test(nacimiento) ? edadDesde(nacimiento) : null;
  const plan = useMemo(() => {
    if (edad === null) return null;
    return planesParaEdad(catalogo.planes, edad, arquero)[0] ?? null;
  }, [catalogo.planes, edad, arquero]);
  const sedesValidas = useMemo(
    () => (edad === null ? catalogo.sedes : catalogo.sedes.filter((s) => turnosPara(catalogo, s, edad, arquero).length > 0)),
    [catalogo, edad, arquero],
  );
  const puedeArquero = edad !== null && edad >= 8 && edad <= 16;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (nombres.trim().length < 2 || apellidos.trim().length < 2) return setError("Escribe nombres y apellidos del alumno.");
    if (edad === null || edad < 3 || edad > 80) return setError("Revisa la fecha de nacimiento.");
    if (!plan) return setError(`No tenemos una categoría para ${edad} años. Escríbenos por WhatsApp y te ubicamos.`);
    if (!sedeId) return setError("Elige la sede.");
    if (!sedesValidas.some((s) => s.id === sedeId)) return setError(`${plan.nombre} no se dicta en esa sede. Elige otra.`);
    if (manual && apoCelular && !celularValido(apoCelular)) return setError("El celular debe tener 9 dígitos y empezar con 9.");
    setCargando(true);
    try {
      const { error } = await supabase().rpc("registrar_alumno", {
        p_nombres: nombres.trim(),
        p_apellidos: apellidos.trim(),
        p_fecha_nacimiento: nacimiento,
        p_sede: sedeId,
        p_plan: plan.id,
        p_apoderado_nombre: manual ? apoNombre.trim() || null : null,
        p_apoderado_celular: manual && apoCelular ? limpiarCelular(apoCelular) : null,
      });
      if (error) throw error;
      alTerminar(nombres.trim());
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <form noValidate onSubmit={enviar} className="campo grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${id}-n`}>Nombres</label>
        <input id={`${id}-n`} className="entrada" maxLength={80} value={nombres} onChange={(e) => setNombres(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-a`}>Apellidos</label>
        <input id={`${id}-a`} className="entrada" maxLength={80} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-f`}>Fecha de nacimiento</label>
        <input id={`${id}-f`} className="entrada tabular" type="date" max={hoyLima()} min="1950-01-01" value={nacimiento} onChange={(e) => setNacimiento(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-s`}>Sede</label>
        <select id={`${id}-s`} className="entrada" value={sedeId} onChange={(e) => setSedeId(e.target.value)}>
          <option value="">Elige la sede</option>
          {catalogo.sedes.map((s) => (
            <option key={s.id} value={s.id} disabled={!sedesValidas.some((v) => v.id === s.id)}>
              {s.nombre} · {s.cancha}
              {!sedesValidas.some((v) => v.id === s.id) ? " (sin grupo para su edad)" : ""}
            </option>
          ))}
        </select>
      </div>
      {puedeArquero && (
        <label className="flex cursor-pointer items-center gap-3 font-sans font-normal sm:col-span-2">
          <input type="checkbox" className="size-5 accent-[var(--color-elite)]" checked={arquero} onChange={(e) => setArquero(e.target.checked)} />
          Entrena como arquero
        </label>
      )}
      {manual && (
        <>
          <div>
            <label htmlFor={`${id}-an`}>Apoderado (opcional)</label>
            <input id={`${id}-an`} className="entrada" maxLength={120} value={apoNombre} onChange={(e) => setApoNombre(e.target.value)} />
          </div>
          <div>
            <label htmlFor={`${id}-ac`}>Celular del apoderado</label>
            <input id={`${id}-ac`} className="entrada tabular" type="tel" inputMode="numeric" maxLength={11} value={apoCelular} onChange={(e) => setApoCelular(e.target.value.replace(/[^\d ]/g, ""))} placeholder="9XX XXX XXX" />
          </div>
        </>
      )}
      <div className="sm:col-span-2" aria-live="polite">
        {edad !== null && (
          <p className="rounded-lg bg-malla px-4 py-3">
            {plan ? (
              <>
                Categoría: <strong>{plan.nombre}</strong> ({edad} años)
              </>
            ) : (
              <>No tenemos categoría para {edad} años. Escríbenos por WhatsApp.</>
            )}
          </p>
        )}
      </div>
      {error && (
        <Aviso tipo="error" className="sm:col-span-2">
          {error}
        </Aviso>
      )}
      <div className="sm:col-span-2">
        <button className="boton boton-rojo w-full sm:w-auto" disabled={cargando}>
          {cargando ? "Registrando…" : manual ? "Inscribir alumno" : "Registrar a mi hijo o hija"}
        </button>
      </div>
    </form>
  );
}
