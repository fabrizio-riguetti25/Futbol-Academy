"use client";

import { useEffect, useState } from "react";
import { IconoAlerta, IconoCheck } from "./iconos";
import { ESTADO_ALUMNO, ESTADO_PAGO, type EstadoAlumno, type EstadoPago } from "@/lib/tipos";
import { CATALOGO_BASE, type Catalogo, type Plan, type Sede } from "@/lib/catalogo";
import { supabase, supabaseConfigurado } from "@/lib/supabase";

export function Aviso({
  tipo = "info",
  children,
  className = "",
}: {
  tipo?: "info" | "exito" | "error" | "alerta";
  children: React.ReactNode;
  className?: string;
}) {
  const estilos = {
    info: "bg-malla text-tinta",
    exito: "bg-[#e3f3ea] text-[#0f4d2a]",
    error: "bg-[#fde8ea] text-[#8a1223]",
    alerta: "bg-[#fff1da] text-[#6b3b00]",
  }[tipo];
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={`flex gap-3 rounded-lg p-3.5 ${estilos} ${className}`}>
      {tipo === "exito" ? <IconoCheck className="mt-0.5 shrink-0" /> : tipo !== "info" ? <IconoAlerta className="mt-0.5 shrink-0" /> : null}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function ChipEstado({ estado }: { estado: EstadoAlumno }) {
  const e = ESTADO_ALUMNO[estado];
  return <span className={`chip ${e.clase}`}>{e.texto}</span>;
}

export function ChipPago({ estado }: { estado: EstadoPago }) {
  const e = ESTADO_PAGO[estado];
  return <span className={`chip ${e.clase}`}>{e.texto}</span>;
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <p className="flex items-center gap-3 py-8 text-niebla" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-malla-200 border-t-elite motion-reduce:animate-none" aria-hidden="true" />
      {texto}
    </p>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-panel)] border-2 border-dashed border-malla-200 p-6 text-center">
      <p className="font-semibold text-tinta">{titulo}</p>
      {children && <div className="mt-2 text-niebla">{children}</div>}
    </div>
  );
}

/** Catálogo leído desde el navegador (para formularios de cuenta y panel). */
export function useCatalogo(): Catalogo {
  const [c, setC] = useState<Catalogo>(CATALOGO_BASE);
  useEffect(() => {
    if (!supabaseConfigurado) return;
    let vivo = true;
    (async () => {
      const sb = supabase();
      const [s, p, a] = await Promise.all([
        sb.from("sedes").select("id,nombre,cancha,direccion,distrito,lat,lng,maps_url,horarios,orden").order("orden"),
        sb.from("planes").select("*").order("orden"),
        sb.from("ajustes").select("clave,valor"),
      ]);
      if (!vivo || s.error || p.error || !s.data?.length || !p.data?.length) return;
      const ajustes = { ...CATALOGO_BASE.ajustes } as Catalogo["ajustes"];
      for (const f of a.data ?? []) (ajustes as Record<string, unknown>)[f.clave] = f.valor;
      setC({
        sedes: s.data as Sede[],
        planes: (p.data as Plan[]).map((x) => ({ ...x, precio: Number(x.precio) })),
        ajustes,
        origen: "supabase",
      });
    })();
    return () => {
      vivo = false;
    };
  }, []);
  return c;
}

export function Titulo({ children, id, accion }: { children: React.ReactNode; id?: string; accion?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 id={id} className="text-[1.75rem] text-elite sm:text-[2rem]">
        {children}
      </h2>
      {accion}
    </div>
  );
}
