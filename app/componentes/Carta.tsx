"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Adorno, Espiga } from "./Adornos";
import Elegir from "./Elegir";
import Foto from "./Foto";
import { Pie } from "./Marco";
import type { Categoria, Producto, Tipo, Web } from "@/lib/tipos";
import { useWeb } from "@/lib/useWeb";
import { soles } from "@/lib/util";

const ancla = (c: Categoria) => c.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");

function precio(p: Producto, tipo: Tipo) {
  if (tipo === "vitrina") return { valor: "En tienda", desde: false };
  if (p.a_cotizar) return { valor: "A cotizar", desde: false };
  const vs = p.variantes.filter((v) => v.precio != null);
  return { valor: soles(Math.min(...vs.map((v) => v.precio!))), desde: vs.length > 1 };
}

// "10, 20 o 30 porciones" · "Medio ciento o ciento"
function tamanos(p: Producto) {
  const n = p.variantes.map((v) => v.nombre);
  if (n.length < 2) return n[0] ?? "";
  const porciones = n.every((x) => / porciones$/.test(x)), t = porciones ? n.map((x) => x.replace(/ porciones$/, "")) : n.map((x, i) => (i ? x.toLowerCase() : x));
  return `${t.slice(0, -1).join(", ")} o ${t.at(-1)}${porciones ? " porciones" : ""}`;
}

function Lista({ c, abrir }: { c: Categoria; abrir: (p: Producto, t: Tipo) => void }) {
  return (
    <section className="carta-grupo" id={ancla(c)}>
      <h3 className="deco">{c.nombre}</h3>
      {c.descripcion && <p className="carta-nota">{c.descripcion}</p>}
      <ul className="carta">
        {c.productos.map((p) => {
          const { valor, desde } = precio(p, c.tipo), contenido = (
            <>
              <Foto clave={p.clave} nombre={p.nombre} tipo={c.tipo} corta />
              <span className="carta-texto">
                <span className="carta-linea"><strong>{p.nombre}</strong><i aria-hidden="true" /><b>{desde && <small>desde </small>}{valor}</b></span>
                {p.descripcion && <small>{p.descripcion}</small>}
                {c.tipo !== "vitrina" && <small className="tamanos">{tamanos(p)}</small>}
              </span>
            </>
          );
          return <li key={p.id}>{c.tipo === "vitrina" ? <div className="carta-item">{contenido}</div> : <button className="carta-item" onClick={() => abrir(p, c.tipo)} aria-label={`${p.nombre}, ${desde ? "desde " : ""}${valor}. Elegir tamaño`}>{contenido}</button>}</li>;
        })}
      </ul>
    </section>
  );
}

export default function Carta({ inicial }: { inicial: Web | null }) {
  const { w, error } = useWeb(inicial), [abierto, setAbierto] = useState<{ p: Producto; tipo: Tipo } | null>(null), [aviso, setAviso] = useState("");
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 6000); return () => clearTimeout(t); }, [aviso]);
  const abrir = (p: Producto, tipo: Tipo) => setAbierto({ p, tipo });
  if (!w) return <><main className="ancho espera">{error ? <><p>{error}</p><button className="boton" onClick={() => location.reload()}>Volver a cargar</button></> : <p>Cargando los productos…</p>}</main><Pie negocio={null} /></>;
  const n = w.negocio, encargos = w.catalogo.filter((c) => c.tipo !== "vitrina"), panes = w.catalogo.filter((c) => c.tipo === "vitrina");
  const brownie = w.catalogo.flatMap((c) => c.productos.map((p) => ({ p, tipo: c.tipo }))).find((x) => x.p.clave === "brownie-dedicatoria");
  const dulces = encargos.find((c) => c.tipo === "bocadito");
  return (
    <>
      <main>
        <section className="ancho carta-intro">
          <p className="rojo-suave">Hecho cada día en Huancayo</p>
          <h2 className="deco">Lo que sale de nuestro horno</h2>
          <p>Toca un producto para elegir el tamaño, el sabor y la dedicatoria. Las tortas se piden con {n.horas_tortas} horas de anticipación y los bocaditos con {n.horas_bocaditos}.</p>
        </section>
        <div className="ancho">{encargos.map((c) => <Lista key={c.id} c={c} abrir={abrir} />)}</div>

        <section className="franja">
          <img src="/fotos/paginas/mesa-bocaditos.jpg" alt="Mesa de bocaditos dulces y salados en bandejas blancas, decorada con tul turquesa" loading="lazy" />
          <div>
            <p className="rojo-suave">Para tus eventos</p>
            <h2 className="deco">Mesas de bocaditos que se acaban primero</h2>
            <p>Por medio ciento o ciento de cada bocadito, listos para servir en cumpleaños, bautizos y reuniones.</p>
            {dulces && <a className="boton redondo" href={`#${ancla(dulces)}`}>Elegir bocaditos</a>}
          </div>
        </section>

        <div className="ancho">{panes.map((c) => <Lista key={c.id} c={c} abrir={abrir} />)}</div>

        {brownie && (
          <section className="ancho regalo">
            <img src="/fotos/paginas/brownie-dedicatoria.jpg" alt="Brownie decorado en su caja, con un mensaje escrito a mano en la tapa" loading="lazy" />
            <div>
              <Espiga />
              <p className="rojo-suave">Para regalar</p>
              <h2 className="deco">Un brownie con tu mensaje en la tapa</h2>
              <p>{brownie.p.descripcion} Lo escribimos a mano, con plumón y resaltador.</p>
              <Adorno />
              <button className="boton redondo" onClick={() => abrir(brownie.p, brownie.tipo)}>Pedir con dedicatoria</button>
            </div>
          </section>
        )}
      </main>
      <Pie negocio={n} />
      {abierto && <Elegir key={abierto.p.id} {...abierto} cerrar={() => setAbierto(null)} agregado={(x) => { setAbierto(null); setAviso(x); }} />}
      <div className="tostada" role="status" data-ver={Boolean(aviso)}>{aviso && <><span>{aviso} está en tu pedido</span><Link href="/pedido">Ver pedido</Link></>}</div>
    </>
  );
}
