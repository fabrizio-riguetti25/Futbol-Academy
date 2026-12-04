"use client";

import { useId, useMemo, useState } from "react";
import {
  type Catalogo,
  type TurnoResuelto,
  fechaLarga,
  hora12,
  proximasFechas,
  textoTurno,
  turnosPara,
} from "@/lib/catalogo";
import { celularValido, limpiarCelular } from "@/lib/validar";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { enlaceWhatsApp } from "@/lib/sitio";
import { descargarIcs, enlaceGoogleCalendar, type Evento } from "@/lib/calendario";
import { IconoAlerta, IconoCalendario, IconoCheck, IconoWhatsApp } from "../iconos";

type Errores = Partial<Record<"nombre" | "edad" | "celular" | "sede" | "correo" | "general", string>>;

const EDADES = Array.from({ length: 67 }, (_, i) => i + 4); // 4 a 70

export function FormularioPrueba({ catalogo }: { catalogo: Catalogo }) {
  const id = useId();
  const [nombre, setNombre] = useState("");
  const [edad, setEdad] = useState<number | "">("");
  const [arquero, setArquero] = useState(false);
  const [celular, setCelular] = useState("");
  const [sedeId, setSedeId] = useState("");
  const [turnoIdx, setTurnoIdx] = useState(0);
  const [fecha, setFecha] = useState("");
  const [correo, setCorreo] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<null | { mensaje: string; evento: Evento | null; guardado: boolean }>(null);

  const puedeArquero = typeof edad === "number" && edad >= 8 && edad <= 16;
  const esArquero = arquero && puedeArquero;
  const sede = catalogo.sedes.find((s) => s.id === sedeId) ?? null;

  const turnos: TurnoResuelto[] = useMemo(
    () => (sede && typeof edad === "number" ? turnosPara(catalogo, sede, edad, esArquero) : []),
    [catalogo, sede, edad, esArquero],
  );
  const turno = turnos[Math.min(turnoIdx, Math.max(turnos.length - 1, 0))] ?? null;
  const fechas = useMemo(() => (turno ? proximasFechas(turno.horario, 4) : []), [turno]);

  const sedesConGrupo = useMemo(
    () =>
      new Set(
        typeof edad === "number"
          ? catalogo.sedes.filter((s) => turnosPara(catalogo, s, edad, esArquero).length > 0).map((s) => s.id)
          : catalogo.sedes.map((s) => s.id),
      ),
    [catalogo, edad, esArquero],
  );

  function validar(): Errores {
    const e: Errores = {};
    if (nombre.trim().length < 2) e.nombre = "Escribe el nombre del alumno.";
    if (edad === "") e.edad = "Elige la edad.";
    if (!celularValido(celular)) e.celular = "Escribe un celular de 9 dígitos que empiece con 9.";
    if (!sedeId) e.sede = "Elige la sede más cerca de ti.";
    if (correo.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo.trim())) e.correo = "Revisa el correo o déjalo vacío.";
    return e;
  }

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length) {
      const primero = Object.keys(e)[0];
      document.getElementById(`${id}-${primero}`)?.focus();
      return;
    }
    const textoTurnoElegido = turno ? `${turno.plan.nombre}: ${textoTurno(turno.horario)}` : "Por coordinar";
    const fechaElegida = turno ? fecha || fechas[0] || "" : "";
    const mensaje = [
      "Hola, quiero agendar la clase de prueba gratis en Fútbol Élite AQP.",
      `Alumno: ${nombre.trim()} (${edad} años)`,
      `Sede: ${sede?.nombre} – ${sede?.cancha}`,
      `Turno: ${textoTurnoElegido}`,
      fechaElegida ? `Fecha: ${fechaLarga(fechaElegida)}` : "",
      `Celular: ${limpiarCelular(celular)}`,
    ]
      .filter(Boolean)
      .join("\n");

    // Abrimos la pestaña ahora (gesto del usuario) para que el navegador no bloquee WhatsApp.
    const pestana = window.open("", "_blank");
    setEnviando(true);
    let guardado = false;
    try {
      if (supabaseConfigurado) {
        const { error } = await supabase().rpc("crear_clase_prueba", {
          p_nombre: nombre.trim(),
          p_edad: edad,
          p_celular: limpiarCelular(celular),
          p_sede: sedeId,
          p_plan: turno?.plan.id ?? null,
          p_turno: textoTurnoElegido.slice(0, 120),
          p_fecha: fechaElegida || null,
          p_correo: correo.trim() || null,
        });
        if (error) throw error;
        guardado = true;
      }
    } catch (err) {
      const msg = mensajeError(err);
      // Si fue un error de datos, lo mostramos y no seguimos; si fue de red, igual abrimos WhatsApp.
      if (!/conexión|Algo salió mal/.test(msg)) {
        pestana?.close();
        setErrores({ general: msg });
        setEnviando(false);
        return;
      }
    }
    const url = enlaceWhatsApp(mensaje);
    if (pestana) pestana.location.href = url;
    const evento: Evento | null =
      turno && sede && fechaElegida
        ? {
            titulo: `Clase de prueba · Fútbol Élite AQP (${nombre.trim()})`,
            fecha: fechaElegida,
            inicio: turno.horario.inicio,
            fin: turno.horario.fin,
            lugar: `${sede.cancha}, ${sede.direccion}, ${sede.distrito}, Arequipa`,
            detalle: `${turno.plan.nombre}. Llega 10 minutos antes con ropa deportiva, zapatillas o chimpunes para grass sintético y agua.`,
          }
        : null;
    setListo({ mensaje: url, evento, guardado });
    setEnviando(false);
  }

  if (listo) {
    return (
      <div className="rounded-[var(--radius-panel)] bg-white p-6 text-tinta shadow-[var(--shadow-tela)] sm:p-8" role="status" aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-cesped text-white">
            <IconoCheck width={24} height={24} />
          </span>
          <h3 className="text-2xl text-elite">¡Listo, te esperamos!</h3>
        </div>
        <p className="mt-4 text-[1.05rem]">
          {listo.guardado ? "Guardamos tu solicitud. " : ""}
          Confirma por WhatsApp y te respondemos con los detalles de la clase.
        </p>
        {listo.evento && (
          <p className="mt-2 font-semibold">
            {fechaLarga(listo.evento.fecha)}, {hora12(listo.evento.inicio)} · {listo.evento.lugar.split(",")[0]}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <a href={listo.mensaje} target="_blank" rel="noopener noreferrer" className="boton boton-verde">
            <IconoWhatsApp /> Abrir WhatsApp
          </a>
          {listo.evento && (
            <>
              <button type="button" className="boton boton-linea" onClick={() => descargarIcs(listo.evento!)}>
                <IconoCalendario /> Guardar en mi calendario
              </button>
              <a href={enlaceGoogleCalendar(listo.evento)} target="_blank" rel="noopener noreferrer" className="enlace self-center">
                Usar Google Calendar
              </a>
            </>
          )}
        </div>
        <button
          type="button"
          className="mt-6 text-[0.95rem] text-niebla underline underline-offset-4 hover:text-elite"
          onClick={() => {
            setListo(null);
            setNombre("");
            setEdad("");
            setArquero(false);
            setFecha("");
          }}
        >
          Agendar a otro alumno
        </button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={enviar}
      className="campo rounded-[var(--radius-panel)] bg-white p-5 text-tinta shadow-[var(--shadow-tela)] sm:p-8"
      aria-describedby={errores.general ? `${id}-general` : undefined}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-nombre`}>Nombre del alumno</label>
          <input
            id={`${id}-nombre`}
            className="entrada"
            autoComplete="off"
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            aria-invalid={!!errores.nombre}
            aria-describedby={errores.nombre ? `${id}-nombre-e` : undefined}
            placeholder="Ej.: Mateo Quispe"
          />
          {errores.nombre && <p id={`${id}-nombre-e`} className="error-campo">{errores.nombre}</p>}
        </div>

        <div>
          <label htmlFor={`${id}-edad`}>Edad</label>
          <select
            id={`${id}-edad`}
            className="entrada"
            value={edad}
            onChange={(e) => {
              setEdad(e.target.value ? Number(e.target.value) : "");
              setTurnoIdx(0);
              setFecha("");
            }}
            aria-invalid={!!errores.edad}
            aria-describedby={errores.edad ? `${id}-edad-e` : undefined}
          >
            <option value="">Elige la edad</option>
            {EDADES.map((n) => (
              <option key={n} value={n}>
                {n} años
              </option>
            ))}
          </select>
          {errores.edad && <p id={`${id}-edad-e`} className="error-campo">{errores.edad}</p>}
        </div>

        <div>
          <label htmlFor={`${id}-celular`}>Celular (WhatsApp)</label>
          <input
            id={`${id}-celular`}
            className="entrada tabular"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={11}
            value={celular}
            onChange={(e) => setCelular(e.target.value.replace(/[^\d ]/g, ""))}
            aria-invalid={!!errores.celular}
            aria-describedby={`${id}-celular-a${errores.celular ? ` ${id}-celular-e` : ""}`}
            placeholder="9XX XXX XXX"
          />
          <p id={`${id}-celular-a`} className="ayuda">9 dígitos, empieza con 9.</p>
          {errores.celular && <p id={`${id}-celular-e`} className="error-campo">{errores.celular}</p>}
        </div>

        {puedeArquero && (
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-malla-200 bg-malla/60 p-3 sm:col-span-2" htmlFor={`${id}-arquero`}>
            <input
              id={`${id}-arquero`}
              type="checkbox"
              className="mt-1 size-5 accent-[var(--color-elite)]"
              checked={arquero}
              onChange={(e) => {
                setArquero(e.target.checked);
                setTurnoIdx(0);
                setFecha("");
              }}
            />
            <span className="font-sans font-normal">
              <span className="font-semibold">Quiere entrenar como arquero</span>
              <span className="block text-[0.95rem] text-niebla">Entrenamiento de arqueros de 8 a 16 años.</span>
            </span>
          </label>
        )}

        <fieldset className="sm:col-span-2">
          <legend className="etiqueta">Sede</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {catalogo.sedes.map((s) => {
              const hay = sedesConGrupo.has(s.id);
              return (
                <label
                  key={s.id}
                  className={`relative flex cursor-pointer flex-col rounded-lg border-2 p-3 transition-colors has-[:checked]:border-elite has-[:checked]:bg-malla has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rojo ${
                    hay ? "border-malla-200 hover:border-cielo" : "border-dashed border-malla-200 opacity-70"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${id}-sede`}
                    id={s.id === catalogo.sedes[0].id ? `${id}-sede` : undefined}
                    value={s.id}
                    checked={sedeId === s.id}
                    onChange={() => {
                      setSedeId(s.id);
                      setTurnoIdx(0);
                      setFecha("");
                    }}
                    className="sr-only"
                  />
                  <span className="font-semibold leading-tight">{s.nombre === "José Luis Bustamante y Rivero" ? "J. L. Bustamante" : s.nombre}</span>
                  <span className="text-[0.92rem] font-normal text-niebla">{s.cancha}</span>
                  {!hay && typeof edad === "number" && (
                    <span className="mt-1 text-[0.85rem] font-normal text-niebla">Sin grupo para {edad} años</span>
                  )}
                </label>
              );
            })}
          </div>
          {errores.sede && <p className="error-campo">{errores.sede}</p>}
        </fieldset>

        <div className="sm:col-span-2" aria-live="polite">
          {sede && typeof edad === "number" && turnos.length > 0 && (
            <div className="rounded-lg bg-elite p-4 text-white sobre-azul">
              <p className="font-cond text-[0.95rem] font-semibold text-cielo">Tu turno en {sede.cancha}</p>
              {turnos.length === 1 ? (
                <p className="mt-1 text-[1.1rem] font-semibold">
                  {turnos[0].plan.nombre}
                  <span className="block font-normal">{textoTurno(turnos[0].horario)}</span>
                </p>
              ) : (
                <div className="mt-2 grid gap-2" role="radiogroup" aria-label="Elige el turno">
                  {turnos.map((t, i) => (
                    <label key={`${t.plan.id}-${t.horario.inicio}`} className="flex cursor-pointer items-center gap-3 rounded-md bg-white/10 px-3 py-2 has-[:checked]:bg-white/20">
                      <input
                        type="radio"
                        name={`${id}-turno`}
                        className="size-4 accent-white"
                        checked={turnoIdx === i}
                        onChange={() => {
                          setTurnoIdx(i);
                          setFecha("");
                        }}
                      />
                      <span>{textoTurno(t.horario)}</span>
                    </label>
                  ))}
                </div>
              )}
              {turno?.horario.referencial && (
                <p className="mt-2 text-[0.9rem] text-cielo">Horario referencial: te lo confirmamos por WhatsApp.</p>
              )}
              {fechas.length > 0 && (
                <div className="mt-4">
                  <label htmlFor={`${id}-fecha`} className="!text-white">¿Qué día vienes?</label>
                  <select id={`${id}-fecha`} className="entrada" value={fecha || fechas[0]} onChange={(e) => setFecha(e.target.value)}>
                    {fechas.map((f) => (
                      <option key={f} value={f}>
                        {fechaLarga(f)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
          {sede && typeof edad === "number" && turnos.length === 0 && (
            <div className="flex gap-3 rounded-lg border border-ambar/40 bg-[#fff6e8] p-4 text-tinta">
              <IconoAlerta className="mt-0.5 shrink-0 text-ambar" />
              <p>
                En {sede.nombre} no tenemos grupo para {edad} años
                {sedesConGrupo.size > 0 ? ". Prueba con otra sede marcada arriba" : ""}. Si envías la solicitud, coordinamos contigo por WhatsApp.
              </p>
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${id}-correo`}>
            Correo <span className="font-normal text-niebla">(opcional, para recordarte la clase)</span>
          </label>
          <input
            id={`${id}-correo`}
            className="entrada"
            type="email"
            autoComplete="email"
            maxLength={120}
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            aria-invalid={!!errores.correo}
            placeholder="nombre@correo.com"
          />
          {errores.correo && <p className="error-campo">{errores.correo}</p>}
        </div>
      </div>

      {errores.general && (
        <p id={`${id}-general`} role="alert" className="mt-5 rounded-lg bg-[#fdecee] p-3 font-semibold text-rojo-700">
          {errores.general}
        </p>
      )}

      <button type="submit" className="boton boton-rojo mt-6 w-full text-[1.15rem]" disabled={enviando} data-agendar>
        {enviando ? "Enviando…" : "Agendar mi clase gratis"}
      </button>
      <p className="mt-3 text-center text-[0.92rem] text-niebla">
        Al enviar aceptas que te contactemos por WhatsApp. Lee{" "}
        <a href="/privacidad" className="enlace">privacidad y condiciones</a>.
      </p>
    </form>
  );
}
