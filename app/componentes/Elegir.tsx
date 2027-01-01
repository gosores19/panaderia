"use client";
import { useEffect, useRef, useState } from "react";
import Foto from "./Foto";
import { Letra } from "./Caja";
import { useCarrito } from "@/lib/carrito";
import type { Producto, Tipo } from "@/lib/tipos";
import { comprimir, soles } from "@/lib/util";

export function Cantidad({ valor, cambiar, max = 50, nombre }: { valor: number; cambiar: (n: number) => void; max?: number; nombre: string }) {
  return (
    <div className="cantidad" role="group" aria-label={`Cantidad de ${nombre}`}>
      <button type="button" aria-label="Quitar uno" disabled={valor <= 1} onClick={() => cambiar(valor - 1)}>−</button>
      <output>{valor}</output>
      <button type="button" aria-label="Agregar uno" disabled={valor >= max} onClick={() => cambiar(valor + 1)}>+</button>
    </div>
  );
}

export default function Elegir({ p, tipo, cerrar, agregado, fotoProducto }: { p: Producto; tipo: Tipo; cerrar: () => void; agregado: (n: string) => void; fotoProducto?: string }) {
  const { agregar, dedicatoria } = useCarrito(), d = useRef<HTMLDialogElement>(null);
  const [v, setV] = useState(p.variantes[0]), [sabor, setSabor] = useState(""), [n, setN] = useState(1), [ded, setDed] = useState(tipo === "torta" ? dedicatoria : ""), [det, setDet] = useState("");
  const [foto, setFoto] = useState<string | null>(null), [error, setError] = useState("");
  useEffect(() => { d.current?.showModal(); }, []);
  const poner = () => {
    if (p.sabores.length && !sabor) return setError("Elige el sabor.");
    if (p.a_cotizar && det.trim().length < 5 && !foto) return setError("Cuéntanos cómo la quieres o sube una foto de referencia.");
    agregar({ variante: v.id, clave: p.clave, nombre: p.nombre, varianteNombre: v.nombre, tipo, unidades: v.unidades, precio: p.a_cotizar ? null : v.precio, cantidad: n, sabor, dedicatoria: ded.trim(), detalle: det.trim(), foto });
    agregado(p.nombre);
  };
  return (
    <dialog ref={d} className="hoja" aria-labelledby="titulo-elegir" onClose={cerrar} onClick={(e) => { if (e.target === d.current) d.current?.close(); }}>
      <form onSubmit={(e) => { e.preventDefault(); poner(); }}>
        <div className="hoja-cab"><Foto clave={p.clave} nombre={p.nombre} tipo={tipo} foto={fotoProducto} corta /><div><h2 id="titulo-elegir">{p.nombre}</h2><p>{p.descripcion}</p></div><button type="button" className="cerrar" aria-label="Cerrar" onClick={() => d.current?.close()}>×</button></div>
        <div className="hoja-cuerpo">
          <fieldset><legend>Tamaño</legend><div className="opciones">{p.variantes.map((x) => <label key={x.id}><input type="radio" name="tam" checked={v.id === x.id} onChange={() => setV(x)} /><span>{x.nombre}{!p.a_cotizar && <b>{soles(x.precio)}</b>}</span></label>)}</div></fieldset>
          {p.sabores.length > 0 && <fieldset><legend>Sabor</legend><div className="opciones">{p.sabores.map((x) => <label key={x}><input type="radio" name="sabor" checked={sabor === x} onChange={() => { setSabor(x); setError(""); }} /><span>{x}</span></label>)}</div></fieldset>}
          {p.a_cotizar && <label className="campo">¿Cómo la quieres?<textarea rows={3} maxLength={400} value={det} onChange={(e) => setDet(e.target.value)} placeholder="Ejemplo: dos pisos, tonos lilas, con mariposas" /></label>}
          {tipo === "torta" && <>
            <label className="campo">Dedicatoria <i>opcional</i><input maxLength={80} value={ded} onChange={(e) => setDed(e.target.value)} placeholder="Feliz día, Valentina" /></label>
            {ded.trim() && <div className="muestra-letra"><Letra texto={ded} /></div>}
            <div className="campo">Foto de referencia <i>opcional</i>
              {foto ? <div className="subida"><img src={foto} alt="Tu foto de referencia" /><button type="button" className="enlace" onClick={() => setFoto(null)}>Quitar foto</button></div>
                : <label className="subir"><input type="file" accept="image/*" onChange={async (e) => { const a = e.target.files?.[0]; e.target.value = ""; if (!a) return; setError(""); try { setFoto(await comprimir(a)); } catch (x: any) { setError(x.message); } }} />Subir una foto</label>}
            </div>
          </>}
          <div className="campo fila">Cantidad<Cantidad valor={n} cambiar={setN} nombre={p.nombre} /></div>
        </div>
        <div className="hoja-pie">{error && <p className="error" role="alert">{error}</p>}<button className="boton grande">Agregar al pedido<b>{p.a_cotizar ? "Precio por cotizar" : soles((v.precio ?? 0) * n)}</b></button></div>
      </form>
    </dialog>
  );
}
