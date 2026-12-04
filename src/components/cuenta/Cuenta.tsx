"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { celularValido, formatoCelular, limpiarCelular } from "@/lib/validar";
import { fechaCorta, soles } from "@/lib/catalogo";
import { METODO, type Alumno, type Pago, type Perfil } from "@/lib/tipos";
import { enlaceWhatsApp } from "@/lib/sitio";
import { Acceso, NuevaClave } from "./Acceso";
import { RegistrarAlumno } from "./RegistrarAlumno";
import { Pagar } from "./Pagar";
import { Carnet } from "../Carnet";
import { Aviso, Cargando, ChipEstado, ChipPago, Titulo, Vacio, useCatalogo } from "../ui";
import { IconoFlecha, IconoMas, IconoQR, IconoSalir, IconoWhatsApp } from "../iconos";

type Vista = { tipo: "inicio" } | { tipo: "pagar"; alumno: Alumno } | { tipo: "carnet"; alumno: Alumno };

export function Cuenta() {
  const [sesion, setSesion] = useState<Session | null | undefined>(supabaseConfigurado ? undefined : null);
  const [recuperando, setRecuperando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [errorUrl, setErrorUrl] = useState("");

  useEffect(() => {
    if (!supabaseConfigurado) return;
    // Errores que llegan en el enlace del correo (#error_description=…)
    // (se lee antes de que Supabase limpie el hash, y se aplica cuando responde la sesión)
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => {
      if (hash.get("error")) setErrorUrl(mensajeError({ code: hash.get("error_code") ?? undefined, message: hash.get("error_description") ?? "" }));
      if (hash.get("type") === "signup") setAviso("¡Cuenta confirmada! Ya puedes registrar a tus hijos.");
      setSesion(data.session);
    });
    const { data } = sb.auth.onAuthStateChange((evento, s) => {
      if (evento === "PASSWORD_RECOVERY") setRecuperando(true);
      setSesion(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabaseConfigurado) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Aviso tipo="alerta">
          <p className="font-semibold">El sistema de cuentas todavía no está conectado.</p>
          <p className="mt-1">
            Mientras tanto, escríbenos por{" "}
            <a className="enlace" href={enlaceWhatsApp("Hola, quiero información sobre mi cuenta en Fútbol Élite AQP.")}>
              WhatsApp
            </a>
            .
          </p>
        </Aviso>
      </div>
    );
  }
  if (sesion === undefined) return <div className="mx-auto max-w-5xl px-4"><Cargando /></div>;
  if (recuperando && sesion)
    return (
      <NuevaClave
        alTerminar={() => {
          setRecuperando(false);
          setAviso("Contraseña actualizada.");
          history.replaceState(null, "", "/cuenta");
        }}
      />
    );
  if (!sesion)
    return (
      <>
        {errorUrl && (
          <div className="mx-auto max-w-md px-4 pt-6">
            <Aviso tipo="error">{errorUrl}</Aviso>
          </div>
        )}
        <Acceso />
      </>
    );
  return <Panel usuarioId={sesion.user.id} correo={sesion.user.email ?? ""} avisoInicial={aviso} />;
}

function Panel({ usuarioId, correo, avisoInicial }: { usuarioId: string; correo: string; avisoInicial: string }) {
  const catalogo = useCatalogo();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [alumnos, setAlumnos] = useState<Alumno[] | null>(null);
  const [pagos, setPagos] = useState<Pago[] | null>(null);
  const [vista, setVista] = useState<Vista>({ tipo: "inicio" });
  const [aviso, setAviso] = useState(avisoInicial);
  const [error, setError] = useState("");
  const [registrando, setRegistrando] = useState(false);

  const cargar = useCallback(async () => {
    const sb = supabase();
    const [p, a, g] = await Promise.all([
      sb.from("perfiles").select("id,nombres,apellidos,dni,celular,rol").eq("id", usuarioId).maybeSingle(),
      sb.from("v_alumnos").select("*").eq("apoderado_id", usuarioId).order("creado_en"),
      sb
        .from("pagos")
        .select("id,alumno_id,plan_id,mensualidad,matricula,monto,metodo,captura_path,estado,motivo_rechazo,presencial,periodo_inicio,periodo_fin,creado_en,revisado_en,alumnos(nombres,apellidos,codigo)")
        .eq("apoderado_id", usuarioId)
        .order("creado_en", { ascending: false })
        .limit(40),
    ]);
    const err = p.error || a.error || g.error;
    if (err) setError(mensajeError(err));
    setPerfil((p.data as Perfil) ?? null);
    setAlumnos((a.data as Alumno[]) ?? []);
    setPagos((g.data as unknown as Pago[]) ?? []);
  }, [usuarioId]);

  useEffect(() => {
    // Carga inicial de datos desde Supabase
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  async function salir() {
    await supabase().auth.signOut();
  }

  const esPersonal = perfil?.rol === "personal" || perfil?.rol === "admin";
  const pendientes = new Set((pagos ?? []).filter((p) => p.estado === "revision").map((p) => p.alumno_id));

  if (vista.tipo !== "inicio") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <button type="button" onClick={() => setVista({ tipo: "inicio" })} className="mb-6 inline-flex items-center gap-2 font-semibold text-elite underline underline-offset-4">
          <IconoFlecha className="rotate-180" /> Volver a mi cuenta
        </button>
        {vista.tipo === "pagar" ? (
          <>
            <h1 className="mb-6 text-[clamp(1.9rem,4vw,2.6rem)] text-elite">Pagar la mensualidad de {vista.alumno.nombres}</h1>
            <Pagar
              alumno={vista.alumno}
              catalogo={catalogo}
              usuarioId={usuarioId}
              alCancelar={() => setVista({ tipo: "inicio" })}
              alTerminar={() => {
                setVista({ tipo: "inicio" });
                setAviso("Recibimos tu pago. Lo revisaremos y verás el estado en “Mis pagos”.");
                cargar();
                window.scrollTo({ top: 0 });
              }}
            />
          </>
        ) : (
          <>
            <h1 className="sr-only">Carnet de {vista.alumno.nombres}</h1>
            <Carnet alumno={vista.alumno} />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(2rem,4.4vw,3rem)] text-elite">Hola{perfil?.nombres ? `, ${perfil.nombres}` : ""}</h1>
          <p className="mt-1 text-niebla">{correo}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {esPersonal && (
            <Link href="/panel" className="boton boton-azul boton-chico">
              Ir al panel de la academia
            </Link>
          )}
          <button type="button" className="boton boton-linea boton-chico" onClick={salir}>
            <IconoSalir /> Salir
          </button>
        </div>
      </div>

      {aviso && <Aviso tipo="exito" className="mt-6">{aviso}</Aviso>}
      {error && <Aviso tipo="error" className="mt-6">{error}</Aviso>}

      <section className="mt-10" aria-labelledby="t-alumnos">
        <Titulo
          id="t-alumnos"
          accion={
            !registrando && (
              <button type="button" className="boton boton-rojo boton-chico" onClick={() => setRegistrando(true)}>
                <IconoMas /> Registrar a mi hijo o hija
              </button>
            )
          }
        >
          Mis alumnos
        </Titulo>

        {registrando && (
          <div className="mt-5 rounded-[var(--radius-panel)] bg-malla p-5 sm:p-6">
            <h3 className="mb-4 text-[1.35rem] text-elite">Registrar a mi hijo o hija</h3>
            <RegistrarAlumno
              catalogo={catalogo}
              alTerminar={(n) => {
                setRegistrando(false);
                setAviso(`Registramos a ${n}. Paga la mensualidad para activar sus clases.`);
                cargar();
              }}
            />
            <button type="button" className="mt-4 text-niebla underline underline-offset-4" onClick={() => setRegistrando(false)}>
              Cancelar
            </button>
          </div>
        )}

        <div className="mt-6">
          {alumnos === null ? (
            <Cargando />
          ) : alumnos.length === 0 ? (
            !registrando && (
              <Vacio titulo="Aún no registras alumnos">
                Registra a tu hijo o hija para pagar la mensualidad y obtener su carnet.
              </Vacio>
            )
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {alumnos.map((a) => (
                <li key={a.id} className="overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-suave)] ring-1 ring-malla-200">
                  <div className="tela sobre-azul flex items-start justify-between gap-3 px-5 py-4 text-white">
                    <div>
                      <p className="font-slab text-[1.4rem] leading-tight">
                        {a.nombres} {a.apellidos}
                      </p>
                      <p className="text-cielo">
                        {a.plan_nombre} · {a.sede_nombre}
                      </p>
                    </div>
                    <ChipEstado estado={a.estado} />
                  </div>
                  <dl className="grid grid-cols-3 divide-x divide-malla-200 border-b border-malla-200 text-center">
                    <div className="px-2 py-4">
                      <dt className="text-[0.9rem] text-niebla">Clases que quedan</dt>
                      <dd className="font-slab text-[1.9rem] leading-none text-elite tabular">{a.clases_restantes}</dd>
                    </div>
                    <div className="px-2 py-4">
                      <dt className="text-[0.9rem] text-niebla">Vence</dt>
                      <dd className="mt-1 font-semibold tabular">{fechaCorta(a.vence)}</dd>
                    </div>
                    <div className="px-2 py-4">
                      <dt className="text-[0.9rem] text-niebla">Matrícula</dt>
                      <dd className="mt-1 font-semibold">{a.matricula_pagada ? "Pagada" : "Pendiente"}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-2 p-4">
                    {pendientes.has(a.id) ? (
                      <p className="flex-1 rounded-md bg-[#fff1da] px-3 py-2 text-[0.95rem] text-[#6b3b00]">Pago en revisión</p>
                    ) : a.estado !== "inactivo" ? (
                      <button type="button" className="boton boton-rojo boton-chico flex-1" onClick={() => setVista({ tipo: "pagar", alumno: a })}>
                        Pagar mensualidad
                      </button>
                    ) : null}
                    <button type="button" className="boton boton-linea boton-chico flex-1" onClick={() => setVista({ tipo: "carnet", alumno: a })}>
                      <IconoQR /> Ver carnet
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-14" aria-labelledby="t-pagos">
        <Titulo id="t-pagos">Mis pagos</Titulo>
        <div className="mt-5">
          {pagos === null ? (
            <Cargando />
          ) : pagos.length === 0 ? (
            <Vacio titulo="Todavía no hay pagos">Cuando pagues una mensualidad aparecerá aquí con su estado.</Vacio>
          ) : (
            <ul className="divide-y divide-malla-200 overflow-hidden rounded-[var(--radius-panel)] bg-white ring-1 ring-malla-200">
              {pagos.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                  <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
                    <p className="font-semibold">
                      {p.alumnos ? `${p.alumnos.nombres} ${p.alumnos.apellidos}` : "Alumno"}
                      <span className="font-normal text-niebla"> · {METODO[p.metodo]}</span>
                    </p>
                    <p className="text-[0.95rem] text-niebla tabular">
                      {fechaCorta(p.creado_en)}
                      {p.periodo_fin ? ` · Cubre hasta el ${fechaCorta(p.periodo_fin)}` : ""}
                      {Number(p.matricula) > 0 ? " · Incluye matrícula" : ""}
                    </p>
                    {p.estado === "rechazado" && p.motivo_rechazo && <p className="mt-1 text-[0.95rem] text-rojo-700">Motivo: {p.motivo_rechazo}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-slab text-[1.2rem] tabular">{soles(Number(p.monto))}</p>
                    <ChipPago estado={p.estado} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-14" aria-labelledby="t-datos">
        <Titulo id="t-datos">Tus datos</Titulo>
        <p className="mt-1 text-niebla">Del padre, madre o apoderado.</p>
        {perfil ? <TusDatos perfil={perfil} alGuardar={(p) => setPerfil(p)} /> : <Cargando />}
      </section>

      <p className="mt-14 flex items-center gap-2 text-niebla">
        ¿Dudas?{" "}
        <a href={enlaceWhatsApp("Hola, tengo una consulta sobre mi cuenta en Fútbol Élite AQP.")} target="_blank" rel="noopener noreferrer" className="enlace inline-flex items-center gap-1.5">
          <IconoWhatsApp /> Escríbenos por WhatsApp
        </a>
      </p>
    </div>
  );
}

function TusDatos({ perfil, alGuardar }: { perfil: Perfil; alGuardar: (p: Perfil) => void }) {
  const id = useId();
  const [nombres, setNombres] = useState(perfil.nombres);
  const [apellidos, setApellidos] = useState(perfil.apellidos);
  const [dni, setDni] = useState(perfil.dni ?? "");
  const [celular, setCelular] = useState(perfil.celular ? formatoCelular(perfil.celular) : "");
  const [estado, setEstado] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEstado(null);
    if (nombres.trim().length < 2) return setEstado({ tipo: "error", texto: "Escribe tus nombres." });
    if (dni && !/^\d{8}$/.test(dni)) return setEstado({ tipo: "error", texto: "El DNI debe tener 8 dígitos." });
    if (celular && !celularValido(celular)) return setEstado({ tipo: "error", texto: "El celular debe tener 9 dígitos y empezar con 9." });
    setGuardando(true);
    const cambios = { nombres: nombres.trim(), apellidos: apellidos.trim(), dni: dni || null, celular: celular ? limpiarCelular(celular) : null };
    const { error } = await supabase().from("perfiles").update(cambios).eq("id", perfil.id);
    setGuardando(false);
    if (error) return setEstado({ tipo: "error", texto: mensajeError(error) });
    alGuardar({ ...perfil, ...cambios });
    setEstado({ tipo: "exito", texto: "Datos guardados." });
  }

  return (
    <form noValidate onSubmit={guardar} className="campo mt-5 grid max-w-3xl gap-4 rounded-[var(--radius-panel)] bg-white p-5 ring-1 ring-malla-200 sm:grid-cols-2 sm:p-6">
      <div>
        <label htmlFor={`${id}-n`}>Nombres</label>
        <input id={`${id}-n`} className="entrada" autoComplete="given-name" maxLength={80} value={nombres} onChange={(e) => setNombres(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-a`}>Apellidos</label>
        <input id={`${id}-a`} className="entrada" autoComplete="family-name" maxLength={80} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-d`}>DNI</label>
        <input id={`${id}-d`} className="entrada tabular" inputMode="numeric" maxLength={8} value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))} />
      </div>
      <div>
        <label htmlFor={`${id}-c`}>Celular</label>
        <input id={`${id}-c`} className="entrada tabular" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={11} value={celular} onChange={(e) => setCelular(e.target.value.replace(/[^\d ]/g, ""))} />
      </div>
      {estado && (
        <Aviso tipo={estado.tipo} className="sm:col-span-2">
          {estado.texto}
        </Aviso>
      )}
      <div className="sm:col-span-2">
        <button className="boton boton-azul" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
