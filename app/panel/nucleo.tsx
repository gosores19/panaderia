"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { alCambiar, esDemo, llamar } from "@/lib/datos";
import type { Datos, Estado, Pedido } from "@/lib/tipos";
import { enlaceWhatsApp, redondo } from "@/lib/util";

export const ESTADO: Record<Estado, string> = { por_cotizar: "Falta el precio", por_confirmar: "Falta el adelanto", confirmado: "Pendiente", preparando: "En preparación", listo: "Listo", entregado: "Entregado", cancelado: "Cancelado" };
export const ORIGEN: Record<string, string> = { web: "Web", whatsapp: "WhatsApp", telefono: "Teléfono", tienda: "Tienda" };
export const MEDIO: Record<string, string> = { yape: "Yape", efectivo: "Efectivo", otro: "Otro" };
export const saldo = (p: Pedido) => redondo((p.total ?? 0) - p.pagado);
// En la demostración los celulares son inventados: WhatsApp se abre sin destinatario
export const escribir = (p: Pedido, t: string) => enlaceWhatsApp(esDemo() ? null : p.celular, t);

type Ctx = { D: Datos; hacer: <T = any>(fn: string, args: Record<string, unknown>, listo?: string) => Promise<T | null>; avisar: (t: string, mal?: boolean) => void; abrir: (id: string) => void };
const C = createContext<Ctx>(null as unknown as Ctx);
export const usePanel = () => useContext(C);

function tono() {
  try { const a = new AudioContext(); [660, 880].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.16; o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.32); }); } catch {}
}

export function Proveedor({ children, abrir, salir }: { children: React.ReactNode; abrir: (id: string) => void; salir: () => void }) {
  const [D, setD] = useState<Datos | null>(null), [error, setError] = useState(""), [aviso, setAviso] = useState<{ t: string; mal?: boolean } | null>(null);
  const vistos = useRef<Set<string> | null>(null), version = useRef(""), caja = useRef<HTMLDivElement>(null);
  const avisar = useCallback((t: string, mal?: boolean) => setAviso({ t, mal }), []);
  // popover: el aviso queda por encima de las ventanas abiertas
  useEffect(() => { const c = caja.current; if (!c) return; try { if (c.matches(":popover-open")) c.hidePopover(); if (aviso) c.showPopover(); } catch {} if (!aviso) return; const i = setTimeout(() => setAviso(null), aviso.mal ? 7000 : 3500); return () => clearTimeout(i); }, [aviso]);

  const cargar = useCallback(async () => {
    try {
      const d = await llamar<Datos>("datos"), web = d.pedidos.filter((p) => p.origen === "web" && ["por_cotizar", "por_confirmar"].includes(p.estado));
      const nuevos = vistos.current ? web.filter((p) => !vistos.current!.has(p.id)) : [];
      vistos.current = new Set([...(vistos.current ?? []), ...web.map((p) => p.id)]);
      if (nuevos.length) { avisar(`Nuevo pedido web de ${nuevos[0].nombre}`); tono(); }
      setD(d); setError("");
    } catch (e: any) { setError(e.message); }
  }, [avisar]);
  useEffect(() => {
    cargar();
    // Cada 20 segundos una consulta mínima; solo descarga todo si algo cambió
    const ver = async () => { if (document.hidden) return; try { const v = JSON.stringify(await llamar("pulso")); if (version.current && v !== version.current) cargar(); version.current = v; } catch {} };
    ver(); const t = setInterval(ver, 20000), no = alCambiar(cargar); document.addEventListener("visibilitychange", ver);
    return () => { clearInterval(t); no(); document.removeEventListener("visibilitychange", ver); };
  }, [cargar]);

  const hacer = useCallback(async (fn: string, args: Record<string, unknown>, listo?: string) => {
    try { const r = await llamar(fn, args); await cargar(); if (listo) avisar(listo); return r; }
    catch (e: any) { avisar(e.message, true); return null; }
  }, [cargar, avisar]);

  if (!D) return <main className="ancho espera">{error ? <><p>{error}</p><button className="boton" onClick={cargar}>Volver a intentar</button><button className="enlace" onClick={salir}>Entrar con otra cuenta</button></> : <p>Cargando el panel…</p>}</main>;
  return <C.Provider value={{ D, hacer, avisar, abrir }}>{children}<div ref={caja} popover="manual" className={`aviso${aviso?.mal ? " mal" : ""}`} role="status">{aviso?.t}</div></C.Provider>;
}

export function Ventana({ titulo, cerrar, children, pie }: { titulo: React.ReactNode; cerrar: () => void; children: React.ReactNode; pie?: React.ReactNode }) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!d.current?.open) d.current?.showModal(); }, []);
  return <dialog ref={d} className="hoja panel-hoja" onClose={cerrar} onClick={(e) => { if (e.target === d.current) d.current?.close(); }}><div className="hoja-marco"><div className="hoja-cab"><div>{titulo}</div><button className="cerrar" aria-label="Cerrar" onClick={() => d.current?.close()}>×</button></div><div className="hoja-cuerpo">{children}</div>{pie && <div className="hoja-pie">{pie}</div>}</div></dialog>;
}
