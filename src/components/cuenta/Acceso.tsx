"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { celularValido, claveFiltrada, claveSegura, limpiarCelular, reglasClave } from "@/lib/validar";
import { Aviso } from "../ui";
import { IconoCheck, IconoQR, IconoX } from "../iconos";

type Modo = "ingresar" | "crear" | "olvide";

function urlRegreso() {
  return `${window.location.origin}/cuenta`;
}

export function ListaReglas({ clave }: { clave: string }) {
  return (
    <ul className="mt-2 grid gap-1 text-[0.92rem] sm:grid-cols-2" aria-label="Requisitos de la contraseña">
      {reglasClave(clave).map((r) => (
        <li key={r.id} className={`flex items-center gap-1.5 ${r.ok ? "text-cesped" : "text-niebla"}`}>
          {r.ok ? <IconoCheck width="1em" height="1em" /> : <IconoX width="1em" height="1em" />}
          <span>
            {r.texto}
            <span className="sr-only">{r.ok ? ": cumplido" : ": falta"}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Acceso() {
  const id = useId();
  const [modo, setModo] = useState<Modo>("ingresar");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [celular, setCelular] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [ver, setVer] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  function cambiar(m: Modo) {
    setModo(m);
    setError("");
    setExito("");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setExito("");
    const mail = correo.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return setError("Escribe un correo válido.");
    try {
      setCargando(true);
      const sb = supabase();
      if (modo === "ingresar") {
        if (!clave) return setError("Escribe tu contraseña.");
        const { error } = await sb.auth.signInWithPassword({ email: mail, password: clave });
        if (error) throw error;
      } else if (modo === "olvide") {
        const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo: urlRegreso() });
        if (error) throw error;
        setExito("Si el correo tiene una cuenta, te enviamos un enlace para crear una nueva contraseña. Revisa también spam.");
      } else {
        if (nombres.trim().length < 2 || apellidos.trim().length < 2) return setError("Escribe tus nombres y apellidos.");
        if (!celularValido(celular)) return setError("Escribe un celular de 9 dígitos que empiece con 9.");
        if (!claveSegura(clave)) return setError("La contraseña aún no cumple todos los requisitos.");
        if (clave !== clave2) return setError("Las contraseñas no coinciden.");
        if (!acepta) return setError("Acepta la política de privacidad y las condiciones para crear tu cuenta.");
        const filtrada = await claveFiltrada(clave);
        if (filtrada) return setError("Esa contraseña apareció en filtraciones de internet. Elige otra que no uses en otros sitios.");
        const { data, error } = await sb.auth.signUp({
          email: mail,
          password: clave,
          options: {
            emailRedirectTo: urlRegreso(),
            data: { nombres: nombres.trim(), apellidos: apellidos.trim(), celular: limpiarCelular(celular) },
          },
        });
        if (error) throw error;
        // Supabase no revela si el correo ya existía: responde con identities vacías.
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          throw { code: "user_already_exists" };
        }
        if (!data.session) {
          setExito(`Te enviamos un correo a ${mail}. Abre el enlace para confirmar tu cuenta y luego ingresa.`);
          setClave("");
          setClave2("");
        }
      }
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  const tituloModo = { ingresar: "Ingresa a tu cuenta", crear: "Crea tu cuenta", olvide: "Recupera tu contraseña" }[modo];

  return (
    <div className="grid min-h-[calc(100dvh-4.25rem)] lg:grid-cols-[1fr_1.05fr]">
      <aside className="tela sobre-azul relative hidden overflow-hidden text-white lg:block">
        <Image
          src="/img/entrenamiento-04.jpg"
          alt=""
          fill
          sizes="50vw"
          className="object-cover opacity-35 mix-blend-luminosity"
          priority
        />
        <div className="relative flex h-full flex-col justify-end p-12 xl:p-16">
          <h2 className="max-w-md text-[2.6rem] leading-[1.02]">Todo lo de tu hijo, en tu celular</h2>
          <ul className="mt-8 space-y-5 text-[1.08rem]">
            <li className="flex gap-4">
              <span className="mt-1 h-6 w-1.5 shrink-0 bg-rojo" aria-hidden="true" />
              <span>
                <strong className="block">Paga desde el celular</strong>
                <span className="text-cielo">Yape, Plin o transferencia: subes la captura y listo.</span>
              </span>
            </li>
            <li className="flex gap-4">
              <span className="mt-1 h-6 w-1.5 shrink-0 bg-rojo" aria-hidden="true" />
              <span>
                <strong className="block">Todo a la vista</strong>
                <span className="text-cielo">Clases que le quedan, vencimiento y el estado de cada pago.</span>
              </span>
            </li>
            <li className="flex gap-4">
              <span className="mt-1 h-6 w-1.5 shrink-0 bg-rojo" aria-hidden="true" />
              <span>
                <strong className="block">Carnet digital</strong>
                <span className="text-cielo">Un código QR propio para marcar asistencia en la cancha.</span>
              </span>
            </li>
          </ul>
        </div>
      </aside>

      <div className="flex items-start justify-center bg-malla px-4 py-10 sm:px-6 lg:items-center lg:py-16">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <p className="flex items-center gap-2 font-cond font-semibold text-elite">
              <IconoQR /> Pagos, clases y carnet digital en un solo lugar
            </p>
          </div>
          {modo !== "olvide" && (
            <div role="tablist" aria-label="Acceso" className="mb-5 grid grid-cols-2 rounded-lg bg-white p-1 shadow-[var(--shadow-suave)]">
              {(["ingresar", "crear"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={modo === m}
                  onClick={() => cambiar(m)}
                  className={`rounded-md py-2.5 font-cond text-[1.02rem] font-bold transition-colors ${
                    modo === m ? "bg-elite text-white" : "text-elite hover:bg-malla"
                  }`}
                >
                  {m === "ingresar" ? "Ingresar" : "Crear cuenta"}
                </button>
              ))}
            </div>
          )}

          <form noValidate onSubmit={enviar} className="campo rounded-[var(--radius-panel)] bg-white p-6 shadow-[var(--shadow-tela)] sm:p-8">
            <h1 className="text-[1.9rem] text-elite">{tituloModo}</h1>
            {modo === "olvide" && <p className="mt-2 text-niebla">Te enviaremos un enlace a tu correo para crear una nueva.</p>}

            <div className="mt-6 grid gap-4">
              {modo === "crear" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${id}-nom`}>Nombres</label>
                    <input id={`${id}-nom`} className="entrada" autoComplete="given-name" maxLength={80} value={nombres} onChange={(e) => setNombres(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor={`${id}-ape`}>Apellidos</label>
                    <input id={`${id}-ape`} className="entrada" autoComplete="family-name" maxLength={80} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor={`${id}-cel`}>Celular (WhatsApp)</label>
                    <input
                      id={`${id}-cel`}
                      className="entrada tabular"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={11}
                      value={celular}
                      onChange={(e) => setCelular(e.target.value.replace(/[^\d ]/g, ""))}
                      placeholder="9XX XXX XXX"
                    />
                  </div>
                </div>
              )}
              <div>
                <label htmlFor={`${id}-mail`}>Correo</label>
                <input
                  id={`${id}-mail`}
                  className="entrada"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="nombre@correo.com"
                />
              </div>
              {modo !== "olvide" && (
                <div>
                  <div className="flex items-end justify-between">
                    <label htmlFor={`${id}-clave`}>Contraseña</label>
                    <button type="button" className="mb-1.5 text-[0.9rem] font-semibold text-elite underline underline-offset-4" onClick={() => setVer((v) => !v)} aria-pressed={ver}>
                      {ver ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                  <input
                    id={`${id}-clave`}
                    className="entrada"
                    type={ver ? "text" : "password"}
                    autoComplete={modo === "crear" ? "new-password" : "current-password"}
                    value={clave}
                    onChange={(e) => setClave(e.target.value)}
                    aria-describedby={modo === "crear" ? `${id}-reglas` : undefined}
                  />
                  {modo === "crear" && (
                    <div id={`${id}-reglas`}>
                      <ListaReglas clave={clave} />
                    </div>
                  )}
                </div>
              )}
              {modo === "crear" && (
                <>
                  <div>
                    <label htmlFor={`${id}-clave2`}>Repite la contraseña</label>
                    <input id={`${id}-clave2`} className="entrada" type={ver ? "text" : "password"} autoComplete="new-password" value={clave2} onChange={(e) => setClave2(e.target.value)} />
                  </div>
                  <label className="flex cursor-pointer items-start gap-3 font-sans text-[0.98rem] font-normal">
                    <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--color-elite)]" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
                    <span>
                      Acepto la{" "}
                      <a href="/privacidad" target="_blank" className="enlace">
                        política de privacidad y las condiciones
                      </a>{" "}
                      de Fútbol Élite AQP.
                    </span>
                  </label>
                </>
              )}
            </div>

            {error && <Aviso tipo="error" className="mt-5">{error}</Aviso>}
            {exito && <Aviso tipo="exito" className="mt-5">{exito}</Aviso>}

            <button type="submit" className="boton boton-rojo mt-6 w-full" disabled={cargando}>
              {cargando ? "Un momento…" : modo === "ingresar" ? "Ingresar" : modo === "crear" ? "Crear mi cuenta" : "Enviar enlace"}
            </button>

            <div className="mt-5 text-center text-[0.98rem]">
              {modo === "ingresar" && (
                <button type="button" className="enlace" onClick={() => cambiar("olvide")}>
                  Olvidé mi contraseña
                </button>
              )}
              {modo === "olvide" && (
                <button type="button" className="enlace" onClick={() => cambiar("ingresar")}>
                  Volver a ingresar
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/** Formulario para elegir nueva contraseña tras abrir el enlace de recuperación. */
export function NuevaClave({ alTerminar }: { alTerminar: () => void }) {
  const id = useId();
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!claveSegura(clave)) return setError("La contraseña aún no cumple todos los requisitos.");
    if (clave !== clave2) return setError("Las contraseñas no coinciden.");
    setCargando(true);
    try {
      if (await claveFiltrada(clave)) throw new Error("Esa contraseña apareció en filtraciones de internet. Elige otra.");
      const { error } = await supabase().auth.updateUser({ password: clave });
      if (error) throw error;
      alTerminar();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="flex justify-center bg-malla px-4 py-12">
      <form noValidate onSubmit={enviar} className="campo w-full max-w-md rounded-[var(--radius-panel)] bg-white p-6 shadow-[var(--shadow-tela)] sm:p-8">
        <h1 className="text-[1.9rem] text-elite">Crea una nueva contraseña</h1>
        <div className="mt-6 grid gap-4">
          <div>
            <label htmlFor={`${id}-c1`}>Nueva contraseña</label>
            <input id={`${id}-c1`} className="entrada" type="password" autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} />
            <ListaReglas clave={clave} />
          </div>
          <div>
            <label htmlFor={`${id}-c2`}>Repite la contraseña</label>
            <input id={`${id}-c2`} className="entrada" type="password" autoComplete="new-password" value={clave2} onChange={(e) => setClave2(e.target.value)} />
          </div>
        </div>
        {error && <Aviso tipo="error" className="mt-5">{error}</Aviso>}
        <button className="boton boton-rojo mt-6 w-full" disabled={cargando}>
          {cargando ? "Guardando…" : "Guardar contraseña"}
        </button>
      </form>
    </div>
  );
}
