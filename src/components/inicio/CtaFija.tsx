"use client";

import { useEffect, useState } from "react";

/**
 * Botón fijo "Agenda tu clase gratis" solo en celular, y solo cuando
 * ningún otro botón de agendar (marcado con data-agendar) está a la vista.
 */
export function CtaFija() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const objetivos = Array.from(document.querySelectorAll("[data-agendar]"));
    if (!objetivos.length || !("IntersectionObserver" in window)) return;
    const vistos = new Set<Element>();
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) vistos.add(e.target);
          else vistos.delete(e.target);
        }
        setVisible(vistos.size === 0);
      },
      { threshold: 0.01 },
    );
    objetivos.forEach((o) => obs.observe(o));
    return () => obs.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-malla-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-300 ease-[var(--ease-salida)] lg:hidden ${
        visible ? "translate-y-0" : "pointer-events-none translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <a href="#clase-gratis" className="boton boton-rojo w-full text-[1.1rem]" tabIndex={visible ? 0 : -1}>
        Agenda tu clase gratis
      </a>
    </div>
  );
}
