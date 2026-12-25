"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { esDemo } from "./datos";
import type { Tipo } from "./tipos";

export type EnCarrito = { k: string; variante: number; clave: string; nombre: string; varianteNombre: string; tipo: Tipo; unidades: number; precio: number | null; cantidad: number; sabor: string; dedicatoria: string; detalle: string; foto: string | null };
type Ctx = { items: EnCarrito[]; listo: boolean; agregar: (i: Omit<EnCarrito, "k">) => void; cambiar: (k: string, c: Partial<EnCarrito>) => void; quitar: (k: string) => void; vaciar: () => void; dedicatoria: string; setDedicatoria: (d: string) => void };
const C = createContext<Ctx>(null as unknown as Ctx);
export const useCarrito = () => useContext(C);
const caja = () => (esDemo() ? "panaderia-carrito-demo" : "panaderia-carrito");

export function Carrito({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<EnCarrito[]>([]), [listo, setListo] = useState(false), [dedicatoria, setDedicatoria] = useState("");
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(caja()) ?? "[]")); } catch {} setListo(true); }, []);
  const guardar = useCallback((f: (a: EnCarrito[]) => EnCarrito[]) => setItems((a) => {
    const n = f(a);
    try { localStorage.setItem(caja(), JSON.stringify(n)); } catch { try { localStorage.setItem(caja(), JSON.stringify(n.map((i) => ({ ...i, foto: null })))); } catch {} }
    return n;
  }), []);
  return <C.Provider value={{
    items, listo, dedicatoria, setDedicatoria,
    agregar: (i) => guardar((a) => [...a, { ...i, k: `${Date.now()}${a.length}` }]),
    cambiar: (k, c) => guardar((a) => a.map((i) => (i.k === k ? { ...i, ...c } : i))),
    quitar: (k) => guardar((a) => a.filter((i) => i.k !== k)),
    vaciar: () => guardar(() => []),
  }}>{children}</C.Provider>;
}
