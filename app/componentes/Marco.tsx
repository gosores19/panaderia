"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCarrito } from "@/lib/carrito";
import { esDemo, HAY_SUPABASE, usarDemo } from "@/lib/datos";
import { NEGOCIO } from "@/lib/negocio";
import type { Negocio } from "@/lib/tipos";
import { hora12, plural } from "@/lib/util";

export function AvisoMuestra() {
  const [demo, setDemo] = useState(false);
  useEffect(() => setDemo(esDemo()), []);
  return (
    <p className="aviso-muestra">
      {demo ? "Demostración: los pedidos son inventados y nada sale de este navegador." : "Página de muestra. Los precios son de ejemplo y los pedidos no llegan a la panadería."}
      {demo && HAY_SUPABASE && <button onClick={() => { usarDemo(false); location.href = "/"; }}>Salir de la demostración</button>}
    </p>
  );
}

export function Cabecera({ muestra = true }: { muestra?: boolean }) {
  const { items } = useCarrito();
  return (
    <>
      {muestra && <AvisoMuestra />}
      <header className="cabecera">
        <div className="ancho">
          <Link href="/" className="marca"><img src="/logo.webp" width={368} height={295} alt={NEGOCIO.completo} /></Link>
          <nav aria-label="Secciones">
            <Link href="/#tortas">Tortas</Link><Link href="/#bocaditos">Bocaditos</Link><Link href="/#panes">Panes</Link><Link href="/mi-pedido">Mi pedido</Link>
          </nav>
          <Link href="/pedido" className="boton ver-pedido">{items.length ? `Ver pedido (${items.length})` : "Ver pedido"}<span className="oculto">{plural(items.length, "producto", "productos")}</span></Link>
        </div>
      </header>
    </>
  );
}

export function Pie({ negocio }: { negocio: Negocio | null }) {
  return (
    <footer className="pie">
      <div className="ancho">
        <div>
          <h2>{NEGOCIO.completo}</h2>
          <p>{negocio?.direccion ?? "Dirección por confirmar"}, {NEGOCIO.ciudad}</p>
          {negocio && <p>Recojo de {hora12(negocio.abre)} a {hora12(negocio.cierra)}</p>}
        </div>
        <ul>
          <li><Link href="/mi-pedido">Consultar mi pedido</Link></li>
          <li><Link href="/panel">Panel de la panadería</Link></li>
        </ul>
        <p className="hecho">Web hecha por DaleTec</p>
      </div>
    </footer>
  );
}
