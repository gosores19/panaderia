"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ajustes, Catalogo, Nuevo } from "./Gestion";
import { Proveedor, usePanel } from "./nucleo";
import { Detalle, Pedidos, Produccion } from "./Pedidos";
import { AvisoMuestra } from "../componentes/Marco";
import { esDemo, sb } from "@/lib/datos";
import { NEGOCIO } from "@/lib/negocio";

const VISTAS = { pedidos: "Pedidos", produccion: "Producción", catalogo: "Catálogo", ajustes: "Ajustes" } as const;
type Vista = keyof typeof VISTAS;

function Entrar() {
  const [correo, setCorreo] = useState(""), [clave, setClave] = useState(""), [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  return (
    <main className="entrar"><img src="/logo.webp" width={368} height={295} alt={NEGOCIO.completo} /><h1>Panel de la panadería</h1>
      <form onSubmit={async (e) => { e.preventDefault(); setOcupado(true); setError(""); const r = await sb().auth.signInWithPassword({ email: correo.trim(), password: clave }); setOcupado(false); if (r.error) setError(/invalid/i.test(r.error.message) ? "El correo o la contraseña no coinciden." : "No se pudo entrar. Revisa tu internet e inténtalo de nuevo."); }}>
        <label className="campo">Correo<input type="email" required autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
        <label className="campo">Contraseña<input type="password" required autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}<button className="boton grande" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
      </form><Link className="enlace" href="/demo">Ver la demostración sin cuenta</Link></main>
  );
}

function Marco({ vista, setVista, nuevo, salir }: { vista: Vista; setVista: (v: Vista) => void; nuevo: () => void; salir: () => void }) {
  const { D } = usePanel(), demo = esDemo();
  return (
    <div className="panel">
      <header className="panel-cab no-imprimir"><img src="/logo.webp" width={368} height={295} alt="" />
        <nav aria-label="Panel">{(Object.keys(VISTAS) as Vista[]).filter((v) => v !== "ajustes" || D.rol === "dueno").map((v) => <button key={v} aria-current={vista === v ? "page" : undefined} onClick={() => setVista(v)}>{VISTAS[v]}</button>)}</nav>
        <div className="panel-acc"><button className="boton" onClick={nuevo}>Nuevo pedido</button><Link className="enlace" href="/" target="_blank">Ver la web</Link>{!demo && <button className="enlace" onClick={salir}>Salir</button>}</div></header>
      <main>{vista === "pedidos" ? <Pedidos /> : vista === "produccion" ? <Produccion /> : vista === "catalogo" ? <Catalogo /> : <Ajustes />}</main>
    </div>
  );
}

export default function Panel() {
  const [entro, setEntro] = useState<boolean | null>(null), [vista, setVista] = useState<Vista>("pedidos"), [abierto, setAbierto] = useState<string | null>(null), [nuevo, setNuevo] = useState(false);
  useEffect(() => {
    if (esDemo()) { setEntro(true); return; }
    sb().auth.getSession().then(({ data }) => setEntro(Boolean(data.session)));
    const { data } = sb().auth.onAuthStateChange((_, s) => setEntro(Boolean(s)));
    return () => data.subscription.unsubscribe();
  }, []);
  if (entro === null) return <main className="ancho espera"><p>Cargando el panel…</p></main>;
  if (!entro) return <Entrar />;
  const salir = () => { sb().auth.signOut({ scope: "local" }); };
  return (
    <>{esDemo() && <AvisoMuestra />}
      <Proveedor abrir={setAbierto} salir={salir}>
        <Marco vista={vista} setVista={setVista} nuevo={() => setNuevo(true)} salir={salir} />
        {abierto && <Detalle key={abierto} id={abierto} cerrar={() => setAbierto(null)} />}
        {nuevo && <Nuevo cerrar={() => setNuevo(false)} creado={(id) => { setNuevo(false); setAbierto(id); }} />}
      </Proveedor></>
  );
}
