"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/errores";
import { type Ajustes, type Horario, type Plan, type Sede, CATALOGO_BASE, textoDias } from "@/lib/catalogo";
import { Aviso, Cargando } from "../ui";
import { IconoMas, IconoX } from "../iconos";
import type { Producto } from "./Ventas";

type Estado = { tipo: "exito" | "error"; texto: string } | null;

/** Precios, matrícula, datos de pago, productos y horarios. Solo el administrador guarda cambios. */
export function Precios({ esAdmin }: { esAdmin: boolean }) {
  const [planes, setPlanes] = useState<Plan[] | null>(null);
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [sedes, setSedes] = useState<Sede[] | null>(null);
  const [estado, setEstado] = useState<Estado>(null);
  const [falloCarga, setFalloCarga] = useState(false);

  const cargar = useCallback(async () => {
    const sb = supabase();
    const [p, a, pr, s] = await Promise.all([
      sb.from("planes").select("*").order("orden"),
      sb.from("ajustes").select("clave,valor"),
      sb.from("productos").select("id,nombre,precio,stock,activo").order("nombre"),
      sb.from("sedes").select("id,nombre,cancha,direccion,distrito,lat,lng,maps_url,horarios,orden").order("orden"),
    ]);
    const err = p.error || a.error || pr.error || s.error;
    if (err) {
      // Sin datos completos no se muestran formularios: guardar con valores vacíos borraría la configuración
      setEstado({ tipo: "error", texto: mensajeError(err) });
      setFalloCarga(true);
      return;
    }
    setFalloCarga(false);
    setPlanes(((p.data as Plan[]) ?? []).map((x) => ({ ...x, precio: Number(x.precio) })));
    const aj: Record<string, unknown> = { ...CATALOGO_BASE.ajustes };
    for (const f of a.data ?? []) aj[f.clave] = f.valor;
    setAjustes(aj as Ajustes);
    setProductos(((pr.data as Producto[]) ?? []).map((x) => ({ ...x, precio: Number(x.precio) })));
    setSedes((s.data as Sede[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  async function guardar(fn: () => PromiseLike<{ error: unknown }>, ok: string) {
    setEstado(null);
    const { error } = await fn();
    if (error) setEstado({ tipo: "error", texto: mensajeError(error) });
    else {
      setEstado({ tipo: "exito", texto: `${ok} La página pública se actualiza en unos minutos.` });
      cargar();
    }
  }

  if (falloCarga && estado?.tipo === "error")
    return (
      <Aviso tipo="error">
        {estado.texto}{" "}
        <button type="button" className="enlace" onClick={() => cargar()}>
          Reintentar
        </button>
      </Aviso>
    );
  if (!planes || !ajustes || !productos || !sedes) return <Cargando />;
  const sb = supabase();
  const bloqueado = !esAdmin;

  return (
    <div className="grid gap-12">
      {bloqueado && <Aviso tipo="alerta">Puedes ver los precios, pero solo un administrador puede cambiarlos.</Aviso>}
      {estado && <Aviso tipo={estado.tipo}>{estado.texto}</Aviso>}

      <section aria-labelledby="pr-planes">
        <h2 id="pr-planes" className="text-[1.6rem] text-elite">Planes y mensualidad</h2>
        <ul className="mt-4 grid gap-3">
          {planes.map((p) => (
            <FilaPlan
              key={p.id}
              plan={p}
              bloqueado={bloqueado}
              alGuardar={(c) => guardar(() => sb.from("planes").update(c).eq("id", p.id), `${p.nombre} guardado.`)}
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="pr-mat" className="grid gap-6 lg:grid-cols-2">
        <FormMatricula
          ajustes={ajustes}
          bloqueado={bloqueado}
          alGuardar={(v) => guardar(() => sb.from("ajustes").update({ valor: v, actualizado_en: new Date().toISOString() }).eq("clave", "matricula"), "Matrícula guardada.")}
        />
        <FormPago
          ajustes={ajustes}
          bloqueado={bloqueado}
          alGuardar={(v) => guardar(() => sb.from("ajustes").update({ valor: v, actualizado_en: new Date().toISOString() }).eq("clave", "pago"), "Datos de pago guardados.")}
        />
      </section>

      <section aria-labelledby="pr-prod">
        <h2 id="pr-prod" className="text-[1.6rem] text-elite">Productos</h2>
        <ul className="mt-4 grid gap-3">
          {productos.map((p) => (
            <FilaProducto
              key={p.id}
              producto={p}
              bloqueado={bloqueado}
              alGuardar={(c) => guardar(() => sb.from("productos").update(c).eq("id", p.id), `${p.nombre} guardado.`)}
            />
          ))}
          {!bloqueado && (
            <FilaProducto
              nuevo
              producto={{ id: "", nombre: "", precio: 0, stock: 0, activo: true }}
              bloqueado={false}
              alGuardar={(c) => guardar(() => sb.from("productos").insert(c), "Producto agregado.")}
            />
          )}
        </ul>
      </section>

      <section aria-labelledby="pr-hor">
        <h2 id="pr-hor" className="text-[1.6rem] text-elite">Horarios por sede</h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          {sedes.map((s) => (
            <EditorHorarios
              key={s.id}
              sede={s}
              planes={planes}
              bloqueado={bloqueado}
              alGuardar={(h) => guardar(() => sb.from("sedes").update({ horarios: h }).eq("id", s.id), `Horarios de ${s.nombre} guardados.`)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function FilaPlan({ plan, bloqueado, alGuardar }: { plan: Plan; bloqueado: boolean; alGuardar: (c: Partial<Plan>) => void }) {
  const [precio, setPrecio] = useState(String(plan.precio));
  const [clases, setClases] = useState(String(plan.clases));
  const [ref, setRef] = useState(plan.referencial);
  const [activo, setActivo] = useState(plan.activo !== false);
  const cambio = Number(precio) !== plan.precio || Number(clases) !== plan.clases || ref !== plan.referencial || activo !== (plan.activo !== false);
  return (
    <li className="campo grid items-end gap-3 rounded-[var(--radius-panel)] bg-white p-4 ring-1 ring-malla-200 sm:grid-cols-[1.6fr_7rem_6rem_auto_auto]">
      <div>
        <p className="font-semibold">{plan.nombre}</p>
        <p className="text-[0.92rem] text-niebla">{plan.edad_min} a {plan.edad_max} años</p>
      </div>
      <div>
        <label htmlFor={`pp-${plan.id}`}>Precio S/</label>
        <input id={`pp-${plan.id}`} className="entrada tabular" type="number" min={0} step="0.5" value={precio} onChange={(e) => setPrecio(e.target.value)} disabled={bloqueado} />
      </div>
      <div>
        <label htmlFor={`pc-${plan.id}`}>Clases</label>
        <input id={`pc-${plan.id}`} className="entrada tabular" type="number" min={1} max={40} value={clases} onChange={(e) => setClases(e.target.value)} disabled={bloqueado} />
      </div>
      <div className="grid gap-1 pb-1 font-sans text-[0.95rem]">
        <label className="!mb-0 flex items-center gap-2 font-normal"><input type="checkbox" checked={ref} onChange={(e) => setRef(e.target.checked)} disabled={bloqueado} className="size-4 accent-[var(--color-elite)]" /> Referencial</label>
        <label className="!mb-0 flex items-center gap-2 font-normal"><input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} disabled={bloqueado} className="size-4 accent-[var(--color-elite)]" /> Visible</label>
      </div>
      <button
        type="button"
        className="boton boton-azul boton-chico"
        disabled={bloqueado || !cambio || !(Number(precio) >= 0) || !(Number(clases) >= 1)}
        onClick={() => alGuardar({ precio: Number(precio), clases: Number(clases), referencial: ref, activo })}
      >
        Guardar
      </button>
    </li>
  );
}

function FormMatricula({ ajustes, bloqueado, alGuardar }: { ajustes: Ajustes; bloqueado: boolean; alGuardar: (v: Ajustes["matricula"]) => void }) {
  const [monto, setMonto] = useState(String(ajustes.matricula?.monto ?? 0));
  const [ref, setRef] = useState(ajustes.matricula?.referencial ?? true);
  return (
    <form
      className="campo grid content-start gap-4 rounded-[var(--radius-panel)] bg-white p-5 ring-1 ring-malla-200"
      onSubmit={(e) => {
        e.preventDefault();
        alGuardar({ monto: Number(monto), referencial: ref });
      }}
    >
      <h2 id="pr-mat" className="text-[1.35rem] text-elite">Matrícula</h2>
      <div>
        <label htmlFor="mat-monto">Monto S/ (una sola vez)</label>
        <input id="mat-monto" className="entrada tabular" type="number" min={0} step="0.5" value={monto} onChange={(e) => setMonto(e.target.value)} disabled={bloqueado} />
      </div>
      <label className="flex items-center gap-2 font-sans font-normal"><input type="checkbox" className="size-4 accent-[var(--color-elite)]" checked={ref} onChange={(e) => setRef(e.target.checked)} disabled={bloqueado} /> Mostrar como referencial</label>
      <button className="boton boton-azul boton-chico w-fit" disabled={bloqueado || !(Number(monto) >= 0)}>Guardar matrícula</button>
    </form>
  );
}

function FormPago({ ajustes, bloqueado, alGuardar }: { ajustes: Ajustes; bloqueado: boolean; alGuardar: (v: Ajustes["pago"]) => void }) {
  const [p, setP] = useState(ajustes.pago);
  const campo = (k: keyof Ajustes["pago"], etiqueta: string, ayuda?: string) => (
    <div>
      <label htmlFor={`pg-${k}`}>{etiqueta}</label>
      <input
        id={`pg-${k}`}
        className="entrada"
        value={String(p[k] ?? "")}
        onChange={(e) => setP({ ...p, [k]: e.target.value || (k === "qr_url" ? null : "") })}
        disabled={bloqueado}
      />
      {ayuda && <p className="ayuda">{ayuda}</p>}
    </div>
  );
  return (
    <form
      className="campo grid content-start gap-4 rounded-[var(--radius-panel)] bg-white p-5 ring-1 ring-malla-200"
      onSubmit={(e) => {
        e.preventDefault();
        if (p.qr_url && !/^(https:\/\/|\/)[^\s"'<>]+$/.test(p.qr_url)) return;
        alGuardar(p);
      }}
    >
      <h2 className="text-[1.35rem] text-elite">Datos de pago (Yape / Plin)</h2>
      {campo("titular", "A nombre de")}
      <div className="grid gap-4 sm:grid-cols-2">
        {campo("yape", "Número Yape")}
        {campo("plin", "Número Plin")}
      </div>
      {campo("banco", "Cuenta para transferencia")}
      {campo("qr_url", "Imagen del QR", "Ruta de la imagen, por ejemplo /pagos/qr-yape.png. Vacío muestra el QR de ejemplo.")}
      <label className="flex items-center gap-2 font-sans font-normal"><input type="checkbox" className="size-4 accent-[var(--color-elite)]" checked={p.referencial} onChange={(e) => setP({ ...p, referencial: e.target.checked })} disabled={bloqueado} /> Datos referenciales (muestra un aviso)</label>
      <button className="boton boton-azul boton-chico w-fit" disabled={bloqueado}>Guardar datos de pago</button>
    </form>
  );
}

function FilaProducto({ producto, bloqueado, nuevo = false, alGuardar }: { producto: Producto; bloqueado: boolean; nuevo?: boolean; alGuardar: (c: Partial<Producto>) => void }) {
  const [nombre, setNombre] = useState(producto.nombre);
  const [precio, setPrecio] = useState(nuevo ? "" : String(producto.precio));
  const [stock, setStock] = useState(nuevo ? "" : String(producto.stock));
  const [activo, setActivo] = useState(producto.activo);
  const valido = nombre.trim().length >= 2 && Number(precio) >= 0 && precio !== "" && Number.isInteger(Number(stock)) && Number(stock) >= 0 && stock !== "";
  const k = producto.id || "nuevo";
  return (
    <li className={`campo grid items-end gap-3 rounded-[var(--radius-panel)] p-4 sm:grid-cols-[1.6fr_7rem_6rem_auto_auto] ${nuevo ? "border-2 border-dashed border-malla-200 bg-transparent" : "bg-white ring-1 ring-malla-200"}`}>
      <div>
        <label htmlFor={`prn-${k}`}>{nuevo ? "Nuevo producto" : "Producto"}</label>
        <input id={`prn-${k}`} className="entrada" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={bloqueado} placeholder="Ej.: Camiseta de entrenamiento" />
      </div>
      <div>
        <label htmlFor={`prp-${k}`}>Precio S/</label>
        <input id={`prp-${k}`} className="entrada tabular" type="number" min={0} step="0.5" value={precio} onChange={(e) => setPrecio(e.target.value)} disabled={bloqueado} />
      </div>
      <div>
        <label htmlFor={`prs-${k}`}>Stock</label>
        <input id={`prs-${k}`} className="entrada tabular" type="number" min={0} step={1} value={stock} onChange={(e) => setStock(e.target.value)} disabled={bloqueado} />
      </div>
      {!nuevo ? (
        <label className="!mb-0 flex items-center gap-2 pb-3 font-sans font-normal"><input type="checkbox" className="size-4 accent-[var(--color-elite)]" checked={activo} onChange={(e) => setActivo(e.target.checked)} disabled={bloqueado} /> A la venta</label>
      ) : (
        <span />
      )}
      <button
        type="button"
        className="boton boton-azul boton-chico"
        disabled={bloqueado || !valido}
        onClick={() => {
          alGuardar({ nombre: nombre.trim(), precio: Number(precio), stock: Number(stock), activo });
          if (nuevo) {
            setNombre("");
            setPrecio("");
            setStock("");
          }
        }}
      >
        {nuevo ? (<><IconoMas /> Agregar</>) : "Guardar"}
      </button>
    </li>
  );
}

function EditorHorarios({ sede, planes, bloqueado, alGuardar }: { sede: Sede; planes: Plan[]; bloqueado: boolean; alGuardar: (h: Horario[]) => void }) {
  const [filas, setFilas] = useState<Horario[]>(sede.horarios);
  const [error, setError] = useState("");
  const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

  function actualizar(i: number, c: Partial<Horario>) {
    setFilas((f) => f.map((h, j) => (j === i ? { ...h, ...c } : h)));
  }

  function guardar() {
    setError("");
    for (const h of filas) {
      if (!h.dias.length) return setError("Cada turno necesita al menos un día.");
      if (!/^\d{2}:\d{2}$/.test(h.inicio) || !/^\d{2}:\d{2}$/.test(h.fin) || h.fin <= h.inicio) return setError("Revisa las horas: el fin debe ser después del inicio.");
    }
    alGuardar(filas);
  }

  return (
    <div className="rounded-[var(--radius-panel)] bg-white p-4 ring-1 ring-malla-200">
      <h3 className="text-[1.2rem] text-elite">{sede.nombre}</h3>
      <p className="text-[0.92rem] text-niebla">{sede.cancha}</p>
      <ul className="mt-3 grid gap-3">
        {filas.map((h, i) => (
          <li key={i} className="campo grid gap-2 rounded-lg bg-malla/60 p-3">
            <div className="flex items-center gap-2">
              <label htmlFor={`hp-${sede.id}-${i}`} className="sr-only">Plan</label>
              <select id={`hp-${sede.id}-${i}`} className="entrada !min-h-10 !py-1.5" value={h.plan_id} onChange={(e) => actualizar(i, { plan_id: e.target.value })} disabled={bloqueado}>
                {planes.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
              {!bloqueado && (
                <button type="button" className="grid size-10 shrink-0 place-items-center rounded-md text-rojo-700 hover:bg-white" aria-label="Quitar turno" onClick={() => setFilas((f) => f.filter((_, j) => j !== i))}>
                  <IconoX />
                </button>
              )}
            </div>
            <fieldset className="flex flex-wrap gap-1" disabled={bloqueado}>
              <legend className="sr-only">Días: {textoDias(h.dias)}</legend>
              {DIAS.map((d, k) => {
                const n = k + 1;
                const on = h.dias.includes(n);
                return (
                  <label key={d} className={`!mb-0 grid size-9 cursor-pointer place-items-center rounded-md text-[0.95rem] font-bold ${on ? "bg-elite text-white" : "bg-white text-niebla"}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => actualizar(i, { dias: on ? h.dias.filter((x) => x !== n) : [...h.dias, n].sort() })} />
                    <span aria-hidden="true">{d}</span>
                    <span className="sr-only">{["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"][k]}</span>
                  </label>
                );
              })}
            </fieldset>
            <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <input aria-label="Hora de inicio" type="time" className="entrada !min-h-10 !py-1.5 tabular" value={h.inicio} onChange={(e) => actualizar(i, { inicio: e.target.value })} disabled={bloqueado} />
              <input aria-label="Hora de fin" type="time" className="entrada !min-h-10 !py-1.5 tabular" value={h.fin} onChange={(e) => actualizar(i, { fin: e.target.value })} disabled={bloqueado} />
              <label className="!mb-0 flex items-center gap-1.5 text-[0.9rem] font-normal"><input type="checkbox" className="size-4 accent-[var(--color-elite)]" checked={h.referencial} onChange={(e) => actualizar(i, { referencial: e.target.checked })} disabled={bloqueado} /> Ref.</label>
            </div>
          </li>
        ))}
      </ul>
      {error && <p className="error-campo">{error}</p>}
      {!bloqueado && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="boton boton-linea boton-chico" onClick={() => setFilas((f) => [...f, { plan_id: planes[0]?.id ?? "", dias: [2, 4], inicio: "16:00", fin: "17:00", referencial: true }])}>
            <IconoMas /> Turno
          </button>
          <button type="button" className="boton boton-azul boton-chico" onClick={guardar}>Guardar horarios</button>
        </div>
      )}
    </div>
  );
}
