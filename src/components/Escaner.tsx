"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconoCamara, IconoX } from "./iconos";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

/**
 * Lector de QR con la cámara trasera. Usa BarcodeDetector cuando el navegador lo tiene
 * (Chrome en Android) y jsQR como respaldo (iPhone/Safari y otros).
 */
export function Escaner({ alLeer, pausado = false }: { alLeer: (codigo: string) => void; pausado?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const lienzo = useRef<HTMLCanvasElement | null>(null);
  const flujo = useRef<MediaStream | null>(null);
  const ultimo = useRef<{ c: string; t: number }>({ c: "", t: 0 });
  const pausaRef = useRef(pausado);
  const leerRef = useRef(alLeer);
  const [activo, setActivo] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    pausaRef.current = pausado;
    leerRef.current = alLeer;
  }, [pausado, alLeer]);

  const detener = useCallback(() => {
    flujo.current?.getTracks().forEach((t) => t.stop());
    flujo.current = null;
    setActivo(false);
  }, []);

  useEffect(() => detener, [detener]);

  async function iniciar() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Este navegador no permite usar la cámara. Escribe el código a mano.");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      flujo.current = s;
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      setActivo(true);
      bucle();
    } catch (e) {
      const nombre = (e as DOMException)?.name;
      setError(
        nombre === "NotAllowedError"
          ? "Permite el acceso a la cámara en el navegador para escanear."
          : nombre === "NotFoundError"
            ? "No encontramos una cámara en este equipo."
            : "No se pudo abrir la cámara. Escribe el código a mano.",
      );
      detener();
    }
  }

  async function bucle() {
    let detector: Detector | null = null;
    const BD = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
    if (BD) {
      try {
        const formatos = (await BD.getSupportedFormats?.()) ?? ["qr_code"];
        if (formatos.includes("qr_code")) detector = new BD({ formats: ["qr_code"] });
      } catch {
        detector = null;
      }
    }
    const jsQR = detector ? null : (await import("jsqr")).default;
    if (!lienzo.current) lienzo.current = document.createElement("canvas");

    const paso = async () => {
      const v = video.current;
      if (!flujo.current || !v) return;
      if (!pausaRef.current && v.readyState >= 2) {
        let texto: string | null = null;
        try {
          if (detector) {
            const r = await detector.detect(v);
            texto = r[0]?.rawValue ?? null;
          } else if (jsQR) {
            const c = lienzo.current!;
            const escala = Math.min(1, 640 / v.videoWidth);
            c.width = Math.round(v.videoWidth * escala);
            c.height = Math.round(v.videoHeight * escala);
            const ctx = c.getContext("2d", { willReadFrequently: true })!;
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const img = ctx.getImageData(0, 0, c.width, c.height);
            texto = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data ?? null;
          }
        } catch {
          texto = null;
        }
        const ahora = Date.now();
        if (texto && (texto !== ultimo.current.c || ahora - ultimo.current.t > 4000)) {
          ultimo.current = { c: texto, t: ahora };
          leerRef.current(texto.trim());
        }
      }
      setTimeout(() => requestAnimationFrame(paso), 180);
    };
    paso();
  }

  return (
    <div>
      <div className={`relative overflow-hidden rounded-[var(--radius-panel)] bg-noche ${activo ? "" : "hidden"}`}>
        <video ref={video} className="aspect-[4/3] w-full object-cover" playsInline muted aria-label="Vista de la cámara" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
          <div className="size-[58%] max-w-72 rounded-2xl border-4 border-white/90 shadow-[0_0_0_100vmax_rgb(11_30_68/0.35)]" />
        </div>
        <button type="button" onClick={detener} className="boton boton-linea boton-chico absolute right-3 top-3 !border-white bg-noche/60 !text-white">
          <IconoX /> Cerrar cámara
        </button>
      </div>
      {!activo && (
        <button type="button" onClick={iniciar} className="boton boton-rojo w-full py-5 text-[1.15rem]">
          <IconoCamara width={24} height={24} /> Escanear carnet con la cámara
        </button>
      )}
      {error && <p className="error-campo mt-2" role="alert">{error}</p>}
    </div>
  );
}
