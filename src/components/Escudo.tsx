/* El escudo es un SVG vectorial estático: no pasa por el optimizador de imágenes. */
/* eslint-disable @next/next/no-img-element */
export function Escudo({
  tamano = 44,
  fondo = false,
  className = "",
  decorativo = false,
}: {
  tamano?: number;
  /** Versión con fondo blanco, para usar sobre azul. */
  fondo?: boolean;
  className?: string;
  decorativo?: boolean;
}) {
  return (
    <img
      src={fondo ? "/brand/escudo-badge.svg" : "/brand/escudo.svg"}
      width={tamano}
      height={Math.round((tamano * 352) / 300)}
      alt={decorativo ? "" : "Escudo de Fútbol Élite AQP"}
      className={className}
      decoding="async"
    />
  );
}

export function Barras({ className = "", animar = false }: { className?: string; animar?: boolean }) {
  return (
    <span className={`barras ${animar ? "barras-entrada" : ""} ${className}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
