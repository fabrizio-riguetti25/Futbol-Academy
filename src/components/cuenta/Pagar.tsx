"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useRef, useState } from "react";
import type { Alumno, Cotizacion } from "@/lib/tipos";
import type { Catalogo } from "@/lib/catalogo";
import { soles } from "@/lib/catalogo";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { MIME, validarCaptura } from "@/lib/validar";
import { Aviso, Cargando } from "../ui";
import { IconoSubir } from "../iconos";
import { useQR } from "../Carnet";

type Metodo = "yape" | "plin" | "transferencia";

export function Pagar({
  alumno,
  catalogo,
  usuarioId,
  alTerminar,
  alCancelar,
}: {
  alumno: Alumno;
  catalogo: Catalogo;
  usuarioId: string;
  alTerminar: () => void;
  alCancelar: () => void;
}) {
  const id = useId();
  const [cot, setCot] = useState<Cotizacion | null>(null);
  const [errorCot, setErrorCot] = useState("");
  const [metodo, setMetodo] = useState<Metodo>("yape");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<string | null>(null);
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pago = catalogo.ajustes.pago;
  const qrEjemplo = useQR("QR DE EJEMPLO · NO PAGAR · Fútbol Élite AQP", 360);

  useEffect(() => {
    supabase()
      .rpc("cotizar_pago", { p_alumno: alumno.id })
      .then(({ data, error }) => {
        if (error) setErrorCot(mensajeError(error));
        else setCot({ ...(data as Cotizacion), total: Number(data.total), mensualidad: Number(data.mensualidad), matricula: Number(data.matricula) });
      });
  }, [alumno.id]);

  useEffect(() => () => {
    if (vista) URL.revokeObjectURL(vista);
  }, [vista]);

  async function elegir(f: File | null) {
    setError("");
    if (!f) return;
    const v = await validarCaptura(f);
    if (!v.ok) {
      setArchivo(null);
      setVista(null);
      if (inputRef.current) inputRef.current.value = "";
      return setError(v.error);
    }
    setArchivo(f);
    setVista(URL.createObjectURL(f));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const v = await validarCaptura(archivo);
    if (!v.ok) return setError(v.error);
    if (!acepta) return setError("Acepta las condiciones de pago para continuar.");
    setEnviando(true);
    try {
      const sb = supabase();
      const ruta = `${usuarioId}/${crypto.randomUUID()}.${v.ext}`;
      const sub = await sb.storage.from("capturas").upload(ruta, archivo!, { contentType: MIME[v.ext], upsert: false, cacheControl: "0" });
      if (sub.error) throw sub.error;
      const { error } = await sb.rpc("enviar_pago", { p_alumno: alumno.id, p_metodo: metodo, p_captura_path: ruta, p_acepta: true });
      if (error) throw error;
      alTerminar();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  if (errorCot) return <Aviso tipo="error">{errorCot}</Aviso>;
  if (!cot) return <Cargando texto="Calculando el total…" />;

  const numero = metodo === "plin" ? pago.plin : pago.yape;

  return (
    <form noValidate onSubmit={enviar} className="campo grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <h3 className="text-[1.4rem] text-elite">1. Revisa el total</h3>
        <dl className="mt-4 divide-y divide-malla-200 rounded-[var(--radius-panel)] bg-white px-5 shadow-[var(--shadow-suave)]">
          <div className="flex justify-between gap-4 py-3">
            <dt>Mensualidad · {cot.plan} ({cot.clases} clases)</dt>
            <dd className="font-semibold tabular">{soles(cot.mensualidad)}</dd>
          </div>
          {cot.incluye_matricula && (
            <div className="flex justify-between gap-4 py-3">
              <dt>Matrícula (una sola vez)</dt>
              <dd className="font-semibold tabular">{soles(cot.matricula)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-4 py-4">
            <dt className="font-semibold">Total a pagar</dt>
            <dd className="font-slab text-[2rem] leading-none text-elite tabular">{soles(cot.total)}</dd>
          </div>
        </dl>

        <h3 className="mt-8 text-[1.4rem] text-elite">2. Paga con Yape o Plin</h3>
        <div className="mt-4 flex flex-col items-center gap-4 rounded-[var(--radius-panel)] bg-white p-5 shadow-[var(--shadow-suave)] sm:flex-row sm:items-start">
          <div className="relative w-44 shrink-0">
            {pago.qr_url ? (
              <img src={pago.qr_url} alt="Código QR para pagar con Yape o Plin" className="w-full rounded-lg" />
            ) : qrEjemplo ? (
              <>
                <img src={qrEjemplo} alt="Código QR de ejemplo: todavía no sirve para pagar" className="w-full rounded-lg opacity-60" />
                <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-rojo py-1 text-center font-cond text-[0.95rem] font-bold text-white">
                  QR DE EJEMPLO
                </span>
              </>
            ) : null}
          </div>
          <div className="text-[1rem]">
            <p className="text-niebla">A nombre de</p>
            <p className="font-semibold">{pago.titular}</p>
            <p className="mt-3 text-niebla">Número para Yape o Plin</p>
            <p className="font-slab text-[1.35rem] tabular">{numero}</p>
            {metodo === "transferencia" && (
              <>
                <p className="mt-3 text-niebla">Cuenta bancaria</p>
                <p className="font-semibold">{pago.banco}</p>
              </>
            )}
            {pago.referencial && <p className="mt-3 text-[0.92rem] text-ambar">Datos de pago referenciales: confírmalos por WhatsApp antes de pagar.</p>}
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-[1.4rem] text-elite">3. Sube la captura</h3>
        <fieldset className="mt-4">
          <legend className="etiqueta">¿Cómo pagaste?</legend>
          <div className="grid grid-cols-3 gap-2">
            {(["yape", "plin", "transferencia"] as const).map((m) => (
              <label key={m} className="flex cursor-pointer items-center justify-center rounded-lg border-2 border-malla-200 bg-white px-2 py-3 font-cond font-bold text-elite transition-colors has-[:checked]:border-elite has-[:checked]:bg-elite has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-rojo">
                <input type="radio" name={`${id}-m`} value={m} checked={metodo === m} onChange={() => setMetodo(m)} className="sr-only" />
                {m === "yape" ? "Yape" : m === "plin" ? "Plin" : "Transferencia"}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-5">
          <label htmlFor={`${id}-f`}>Captura del pago</label>
          <label
            htmlFor={`${id}-f`}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-panel)] border-2 border-dashed border-cielo bg-white px-4 py-6 text-center transition-colors hover:border-elite hover:bg-malla/50"
          >
            {vista ? (
              <img src={vista} alt="Vista previa de la captura" className="max-h-64 rounded-lg" />
            ) : (
              <>
                <IconoSubir width={28} height={28} className="text-elite" />
                <span className="font-semibold text-elite">Elegir imagen</span>
                <span className="text-[0.92rem] font-normal text-niebla">JPG, PNG o WEBP de hasta 2 MB</span>
              </>
            )}
          </label>
          <input
            ref={inputRef}
            id={`${id}-f`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => elegir(e.target.files?.[0] ?? null)}
          />
          {vista && (
            <button type="button" className="mt-2 text-[0.95rem] font-semibold text-elite underline underline-offset-4" onClick={() => inputRef.current?.click()}>
              Cambiar imagen
            </button>
          )}
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 font-sans font-normal">
          <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--color-elite)]" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
          <span>
            Acepto las <a href="/privacidad#condiciones" target="_blank" className="enlace">condiciones de pago</a>: la mensualidad se paga por adelantado y{" "}
            <strong>no hay devoluciones</strong>.
          </span>
        </label>

        {error && <Aviso tipo="error" className="mt-5">{error}</Aviso>}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button className="boton boton-rojo" disabled={enviando}>
            {enviando ? "Enviando…" : `Enviar pago de ${soles(cot.total)}`}
          </button>
          <button type="button" className="boton boton-linea" onClick={alCancelar}>
            Volver
          </button>
        </div>
        <p className="mt-3 text-[0.95rem] text-niebla">Revisamos los pagos el mismo día. Verás el estado en “Mis pagos”.</p>
      </div>
    </form>
  );
}
