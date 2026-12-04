"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { useQR } from "./Carnet";
import { Escaner } from "./Escaner";
import { Aviso } from "./ui";

export function PruebaQR() {
  const [texto, setTexto] = useState("FE-7K3P9QXM");
  const [leidos, setLeidos] = useState<{ t: string; ok: boolean; h: string }[]>([]);
  const qr = useQR(texto || " ", 400);

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="pq-gen" className="campo">
        <h2 id="pq-gen" className="text-[1.5rem] text-elite">1. Genera un código</h2>
        <label htmlFor="pq-texto" className="mt-4">Texto del QR</label>
        <input id="pq-texto" className="entrada tabular" maxLength={60} value={texto} onChange={(e) => setTexto(e.target.value.toUpperCase())} />
        <div className="mt-4 w-64 rounded-xl bg-white p-3 ring-1 ring-malla-200">
          {qr && <img src={qr} alt={`QR de prueba con el texto ${texto}`} className="w-full [image-rendering:pixelated]" />}
        </div>
        <p className="ayuda">Ábrelo en otra pantalla y escanéalo con el celular desde la derecha.</p>
      </section>
      <section aria-labelledby="pq-lee">
        <h2 id="pq-lee" className="text-[1.5rem] text-elite">2. Escanea</h2>
        <div className="mt-4">
          <Escaner
            alLeer={(t) =>
              setLeidos((l) => [{ t, ok: t === texto, h: new Date().toLocaleTimeString("es-PE") }, ...l].slice(0, 10))
            }
          />
        </div>
        <ul className="mt-4 grid gap-2" aria-live="polite">
          {leidos.map((l, i) => (
            <li key={i}>
              <Aviso tipo={l.ok ? "exito" : "alerta"}>
                <span className="tabular">{l.h}</span> · leído <strong className="tabular">{l.t}</strong>
                {l.ok ? " · coincide" : " · no coincide con el código generado"}
              </Aviso>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
