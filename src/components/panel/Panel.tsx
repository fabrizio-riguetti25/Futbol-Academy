"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import type { Perfil } from "@/lib/tipos";
import { Aviso, Cargando, useCatalogo } from "../ui";
import { Resumen } from "./Resumen";
import { Pagos } from "./Pagos";
import { Alumnos } from "./Alumnos";
import { Asistencia } from "./Asistencia";
import { Pruebas } from "./Pruebas";
import { Ventas } from "./Ventas";
import { Precios } from "./Precios";

export const PESTANAS = [
  { id: "resumen", texto: "Resumen" },
  { id: "pagos", texto: "Pagos" },
  { id: "alumnos", texto: "Alumnos" },
  { id: "asistencia", texto: "Asistencia" },
  { id: "pruebas", texto: "Clases de prueba" },
  { id: "ventas", texto: "Ventas" },
  { id: "precios", texto: "Precios" },
] as const;
export type IdPestana = (typeof PESTANAS)[number]["id"];

export function PanelAcademia() {
  const [sesion, setSesion] = useState<Session | null | undefined>(supabaseConfigurado ? undefined : null);
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(undefined);

  useEffect(() => {
    if (!supabaseConfigurado) return;
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sesion) return;
    supabase()
      .from("perfiles")
      .select("id,nombres,apellidos,dni,celular,rol")
      .eq("id", sesion.user.id)
      .maybeSingle()
      .then(({ data }) => setPerfil((data as Perfil) ?? null));
  }, [sesion]);

  if (!supabaseConfigurado)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Aviso tipo="alerta">Conecta Supabase (variables de entorno) para usar el panel.</Aviso>
      </div>
    );
  if (sesion === undefined || (sesion && perfil === undefined)) return <div className="mx-auto max-w-6xl px-4"><Cargando /></div>;
  if (!sesion)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Aviso tipo="info">
          <p className="font-semibold">Ingresa con tu cuenta del personal.</p>
          <Link href="/cuenta" className="boton boton-azul boton-chico mt-3">Ir a ingresar</Link>
        </Aviso>
      </div>
    );
  if (!perfil || (perfil.rol !== "personal" && perfil.rol !== "admin"))
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Aviso tipo="error">
          <p className="font-semibold">Esta sección es solo para el personal de la academia.</p>
          <Link href="/cuenta" className="enlace mt-2 inline-block">Volver a mi cuenta</Link>
        </Aviso>
      </div>
    );
  return <Escritorio perfil={perfil} />;
}

function Escritorio({ perfil }: { perfil: Perfil }) {
  const catalogo = useCatalogo();
  const [tab, setTab] = useState<IdPestana>("resumen");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const leer = () => {
      const h = window.location.hash.slice(1) as IdPestana;
      if (PESTANAS.some((p) => p.id === h)) setTab(h);
    };
    leer();
    window.addEventListener("hashchange", leer);
    return () => window.removeEventListener("hashchange", leer);
  }, []);

  const ir = useCallback((id: IdPestana, foco = false) => {
    setTab(id);
    history.replaceState(null, "", `#${id}`);
    if (foco) refs.current[id]?.focus();
  }, []);

  function teclado(e: React.KeyboardEvent, i: number) {
    const n = PESTANAS.length;
    let j = -1;
    if (e.key === "ArrowRight") j = (i + 1) % n;
    else if (e.key === "ArrowLeft") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    if (j >= 0) {
      e.preventDefault();
      ir(PESTANAS[j].id, true);
    }
  }

  const esAdmin = perfil.rol === "admin";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] text-elite">Panel de la academia</h1>
          <p className="text-niebla">
            {perfil.nombres || "Personal"} · {esAdmin ? "Administrador" : "Personal"}
          </p>
        </div>
        <Link href="/cuenta" className="enlace">Mi cuenta</Link>
      </div>

      <div className="sticky top-[4.25rem] z-20 -mx-4 mt-6 border-b border-malla-200 bg-[#f7f9fc]/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:top-[4.75rem] lg:-mx-8 lg:px-8">
        <div role="tablist" aria-label="Secciones del panel" className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {PESTANAS.map((p, i) => (
            <button
              key={p.id}
              ref={(el) => {
                refs.current[p.id] = el;
              }}
              id={`tab-${p.id}`}
              role="tab"
              type="button"
              aria-selected={tab === p.id}
              aria-controls={`panel-${p.id}`}
              tabIndex={tab === p.id ? 0 : -1}
              onClick={() => ir(p.id)}
              onKeyDown={(e) => teclado(e, i)}
              className={`relative shrink-0 whitespace-nowrap px-3.5 py-3.5 font-cond text-[1.02rem] font-bold transition-colors ${
                tab === p.id ? "text-elite" : "text-niebla hover:text-elite"
              }`}
            >
              {p.texto}
              {tab === p.id && <span className="absolute inset-x-2 bottom-0 h-1 rounded-t bg-rojo" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0} className="pt-8 outline-none">
        {tab === "resumen" && <Resumen ir={ir} />}
        {tab === "pagos" && <Pagos />}
        {tab === "alumnos" && <Alumnos catalogo={catalogo} />}
        {tab === "asistencia" && <Asistencia catalogo={catalogo} />}
        {tab === "pruebas" && <Pruebas catalogo={catalogo} />}
        {tab === "ventas" && <Ventas />}
        {tab === "precios" && <Precios esAdmin={esAdmin} />}
      </div>
    </div>
  );
}
