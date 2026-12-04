"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { fechaCorta, soles } from "@/lib/catalogo";
import { METODO, type MetodoPago } from "@/lib/tipos";
import { Aviso, Cargando, Vacio } from "../ui";

export type Producto = { id: string; nombre: string; precio: number; stock: number; activo: boolean };
type Venta = {
  id: string;
  cantidad: number;
  total: number;
  metodo: MetodoPago;
  creado_en: string;
  productos: { nombre: string } | null;
};

export function Ventas() {
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [ventas, setVentas] = useState<Venta[] | null>(null);
  const [productoId, setProductoId] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const sb = supabase();
    const [p, v] = await Promise.all([
      sb.from("productos").select("id,nombre,precio,stock,activo").eq("activo", true).order("nombre"),
      sb.from("ventas").select("id,cantidad,total,metodo,creado_en,productos(nombre)").order("creado_en", { ascending: false }).limit(20),
    ]);
    if (p.error || v.error) setError(mensajeError(p.error || v.error));
    setProductos(((p.data as Producto[]) ?? []).map((x) => ({ ...x, precio: Number(x.precio) })));
    setVentas((v.data as unknown as Venta[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  const producto = useMemo(() => productos?.find((p) => p.id === productoId) ?? null, [productos, productoId]);

  async function vender(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAviso("");
    if (!producto) return setError("Elige un producto.");
    if (cantidad < 1) return setError("La cantidad debe ser al menos 1.");
    if (cantidad > producto.stock) return setError(`Solo quedan ${producto.stock} unidades de ${producto.nombre}.`);
    setOcupado(true);
    const { error } = await supabase().rpc("registrar_venta", { p_producto: producto.id, p_cantidad: cantidad, p_metodo: metodo });
    setOcupado(false);
    if (error) return setError(mensajeError(error));
    setAviso(`Venta registrada: ${cantidad} × ${producto.nombre} = ${soles(producto.precio * cantidad)}.`);
    setCantidad(1);
    cargar();
  }

  if (productos === null) return <Cargando />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <section aria-labelledby="v-nueva">
        <h2 id="v-nueva" className="text-[1.6rem] text-elite">Nueva venta</h2>
        {productos.length === 0 ? (
          <Vacio titulo="No hay productos a la venta">Agrega productos y su stock en la pestaña Precios.</Vacio>
        ) : (
          <form onSubmit={vender} className="campo mt-4 grid gap-4 rounded-[var(--radius-panel)] bg-white p-5 ring-1 ring-malla-200">
            <div>
              <label htmlFor="v-prod">Producto</label>
              <select id="v-prod" className="entrada" value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                <option value="">Elige un producto</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.stock === 0}>
                    {p.nombre} · {soles(p.precio)} · {p.stock === 0 ? "sin stock" : `${p.stock} en stock`}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-cant">Cantidad</label>
                <input id="v-cant" className="entrada tabular" type="number" min={1} max={producto?.stock ?? 100} value={cantidad} onChange={(e) => setCantidad(Math.max(1, Number(e.target.value) || 1))} />
              </div>
              <div>
                <label htmlFor="v-met">Pago</label>
                <select id="v-met" className="entrada" value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPago)}>
                  {(["efectivo", "yape", "plin", "transferencia"] as const).map((m) => (
                    <option key={m} value={m}>{METODO[m]}</option>
                  ))}
                </select>
              </div>
            </div>
            {producto && (
              <p className="flex items-baseline justify-between rounded-lg bg-malla px-4 py-3">
                <span>Total</span>
                <span className="font-slab text-[1.6rem] text-elite tabular">{soles(producto.precio * cantidad)}</span>
              </p>
            )}
            {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
            {error && <Aviso tipo="error">{error}</Aviso>}
            <button className="boton boton-rojo" disabled={ocupado || !producto}>{ocupado ? "Registrando…" : "Registrar venta"}</button>
          </form>
        )}
      </section>

      <section aria-labelledby="v-ult">
        <h2 id="v-ult" className="text-[1.6rem] text-elite">Últimas ventas</h2>
        <div className="mt-4">
          {ventas === null ? (
            <Cargando />
          ) : ventas.length === 0 ? (
            <Vacio titulo="Aún no hay ventas" />
          ) : (
            <ul className="divide-y divide-malla-200 overflow-hidden rounded-[var(--radius-panel)] bg-white ring-1 ring-malla-200">
              {ventas.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="font-semibold">{v.cantidad} × {v.productos?.nombre ?? "Producto"}</p>
                    <p className="text-[0.92rem] text-niebla tabular">{fechaCorta(v.creado_en)} · {METODO[v.metodo]}</p>
                  </div>
                  <p className="font-semibold tabular">{soles(Number(v.total))}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
