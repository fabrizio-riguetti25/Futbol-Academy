"use client";

type Celda = string | number | boolean | null | undefined;

/** Descarga una hoja de Excel (.xlsx real). La librería se carga solo al usarla. */
export async function descargarExcel(nombreArchivo: string, encabezados: string[], filas: Celda[][]) {
  const { default: escribir } = await import("write-excel-file/browser");
  const datos = [
    encabezados.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...filas.map((f) => f.map((v) => (v === null || v === undefined || v === "" ? null : { value: v }))),
  ];
  await escribir(datos as never).toFile(nombreArchivo);
}
