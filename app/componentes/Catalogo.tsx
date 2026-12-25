"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Elegir from "./Elegir";
import Foto from "./Foto";
import { esDemo, llamar } from "@/lib/datos";
import type { Producto, Tipo, Web } from "@/lib/tipos";
import { soles } from "@/lib/util";

export default function Catalogo({ inicial }: { inicial: Web | null }) {
  const [w, setW] = useState(inicial), [error, setError] = useState(""), [abierto, setAbierto] = useState<{ p: Producto; tipo: Tipo } | null>(null), [aviso, setAviso] = useState("");
  useEffect(() => { if (!inicial || esDemo()) llamar<Web>("web").then(setW).catch((e) => setError(e.message)); }, [inicial]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 6000); return () => clearTimeout(t); }, [aviso]);
  if (!w) return <div className="ancho espera" id="tortas">{error ? <><p>{error}</p><button className="boton" onClick={() => location.reload()}>Volver a cargar</button></> : <p>Cargando el catálogo…</p>}</div>;
  const abrir = (p: Producto, tipo: Tipo) => setAbierto({ p, tipo });
  const tortas = w.catalogo.filter((c) => c.tipo === "torta"), bocaditos = w.catalogo.filter((c) => c.tipo === "bocadito"), panes = w.catalogo.filter((c) => c.tipo === "vitrina"), n = w.negocio;
  const aMedida = tortas.flatMap((c) => c.productos).find((p) => p.a_cotizar);
  return (
    <>
      <section className="ancho seccion" id="tortas">
        <div className="titulo"><h2>Tortas</h2><p>Pídelas con {n.horas_tortas} horas de anticipación.</p></div>
        <div className="tortas">
          {tortas.flatMap((c) => c.productos).filter((p) => p !== aMedida).map((p) => (
            <button key={p.id} className="pieza" onClick={() => abrir(p, "torta")}>
              <Foto clave={p.clave} nombre={p.nombre} tipo="torta" /><strong>{p.nombre}</strong><span>{p.descripcion}</span>
              <em>{p.variantes.length > 1 ? "Desde " : ""}{soles(Math.min(...p.variantes.map((v) => v.precio ?? 0)))}</em>
            </button>
          ))}
        </div>
        {aMedida && <div className="a-medida"><Foto clave={aMedida.clave} nombre={aMedida.nombre} tipo="torta" /><div><h3>{aMedida.nombre}</h3><p>{aMedida.descripcion}</p><button className="boton" onClick={() => abrir(aMedida, "torta")}>Contar mi idea</button></div></div>}
      </section>
      <section className="ancho seccion" id="bocaditos">
        <div className="titulo"><h2>Bocaditos</h2><p>Por medio ciento o ciento, con {n.horas_bocaditos} horas de anticipación.</p></div>
        <div className="bandejas">
          {bocaditos.map((c) => (
            <div key={c.id}><h3>{c.nombre}</h3>
              <ul>{c.productos.map((p) => { const ciento = p.variantes.at(-1); return (
                <li key={p.id}><button onClick={() => abrir(p, "bocadito")}><Foto clave={p.clave} nombre={p.nombre} tipo="bocadito" corta /><span><strong>{p.nombre}</strong><small>{p.descripcion}</small></span><em>{soles(ciento?.precio ?? null)}<small>{ciento?.nombre.toLowerCase()}</small></em></button></li>); })}</ul>
            </div>
          ))}
        </div>
      </section>
      {panes.map((c) => (
        <section className="panes" id="panes" key={c.id}><div className="ancho">
          <div className="titulo"><h2>{c.nombre}</h2><p>{c.descripcion}</p></div>
          <ul>{c.productos.map((p) => <li key={p.id}><Foto clave={p.clave} nombre={p.nombre} tipo="vitrina" corta />{p.nombre}</li>)}</ul>
        </div></section>
      ))}
      <section className="ancho seccion" id="como">
        <div className="titulo"><h2>Cómo se pide</h2></div>
        <ol className="pasos">
          <li><h3>Arma tu pedido</h3><p>Elige productos, tamaño y dedicatoria. No necesitas crear una cuenta.</p></li>
          <li><h3>Elige día y hora de recojo</h3><p>El calendario te muestra solo los días con cupo.</p></li>
          <li><h3>Deja el {n.adelanto_pct}&nbsp;% de adelanto</h3><p>Por Yape. La panadería revisa el pago y te confirma por WhatsApp.</p></li>
          <li><h3>Recoge en la tienda</h3><p>Pagas el saldo cuando recibes tu pedido.</p></li>
        </ol>
      </section>
      {abierto && <Elegir key={abierto.p.id} {...abierto} cerrar={() => setAbierto(null)} agregado={(x) => { setAbierto(null); setAviso(x); }} />}
      <div className="tostada" role="status" data-ver={Boolean(aviso)}>{aviso && <><span>{aviso} está en tu pedido</span><Link href="/pedido">Ver pedido</Link></>}</div>
    </>
  );
}
