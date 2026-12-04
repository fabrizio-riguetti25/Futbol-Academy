"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { Alumno } from "@/lib/tipos";
import { fechaCorta } from "@/lib/catalogo";

export function useQR(texto: string, ancho = 480) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    QRCode.toDataURL(texto, { errorCorrectionLevel: "M", margin: 2, width: ancho, color: { dark: "#0b1e44", light: "#ffffff" } })
      .then((u) => vivo && setSrc(u))
      .catch(() => vivo && setSrc(null));
    return () => {
      vivo = false;
    };
  }, [texto, ancho]);
  return src;
}

/** Carnet con forma de camiseta del club: azul, franjas rojas y el código QR como dorsal. */
export function Carnet({ alumno }: { alumno: Alumno }) {
  const qr = useQR(alumno.codigo);
  return (
    <figure className="mx-auto w-full max-w-[22rem]">
      <div className="tela sobre-azul relative overflow-hidden rounded-[18px] text-white shadow-[var(--shadow-tela)]">
        <div className="flex items-center gap-3 px-5 pb-3 pt-5">
          <img src="/brand/escudo-badge.svg" alt="" width={44} height={52} className="h-[3.25rem] w-auto" />
          <div className="leading-tight">
            <p className="font-slab text-[1.15rem]">Fútbol Élite AQP</p>
            <p className="font-cond text-[0.9rem] font-semibold text-cielo">Carnet de alumno</p>
          </div>
        </div>
        <div className="flex h-2" aria-hidden="true">
          <span className="flex-1 bg-rojo" />
          <span className="w-3 bg-white" />
          <span className="flex-1 bg-rojo" />
        </div>
        <div className="px-5 pb-5 pt-4">
          <p className="font-slab text-[1.6rem] uppercase leading-[1.05] tracking-[0.01em]">{alumno.nombres}</p>
          <p className="font-cond text-[1.05rem] font-semibold uppercase tracking-[0.06em] text-cielo">{alumno.apellidos}</p>
          <div className="mt-4 rounded-xl bg-white p-3">
            {qr ? (
              <img src={qr} alt={`Código QR del carnet ${alumno.codigo}`} className="aspect-square w-full [image-rendering:pixelated]" />
            ) : (
              <div className="aspect-square w-full animate-pulse rounded bg-malla motion-reduce:animate-none" />
            )}
            <p className="mt-1 text-center font-cond text-[1.35rem] font-bold tracking-[0.12em] text-noche tabular">{alumno.codigo}</p>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.95rem]">
            <div>
              <dt className="text-cielo">Categoría</dt>
              <dd className="font-semibold leading-snug">{alumno.plan_nombre}</dd>
            </div>
            <div>
              <dt className="text-cielo">Sede</dt>
              <dd className="font-semibold leading-snug">{alumno.sede_nombre}</dd>
            </div>
            <div>
              <dt className="text-cielo">Vence</dt>
              <dd className="font-semibold tabular">{fechaCorta(alumno.vence)}</dd>
            </div>
            <div>
              <dt className="text-cielo">Clases</dt>
              <dd className="font-semibold tabular">{alumno.clases_restantes}</dd>
            </div>
          </dl>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-[0.95rem] text-niebla">
        Muéstralo en la cancha. Sube el brillo del celular para que se lea rápido.
      </figcaption>
    </figure>
  );
}
