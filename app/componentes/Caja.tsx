"use client";
import { useState } from "react";
import { useCarrito } from "@/lib/carrito";

// Letra de plumón negro repasada con resaltador, como la escriben en la tapa de cada caja
export function Letra({ texto }: { texto: string }) {
  return <span className="letra"><span aria-hidden="true">{texto}</span><b>{texto}</b></span>;
}

export default function Caja({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState("Feliz cumpleaños, mamá"), { setDedicatoria } = useCarrito();
  return (
    <div className="caja-zona">
      <div className="caja">
        <div className="tapa" data-largo={t.length > 38 ? "mucho" : t.length > 20 ? "medio" : "poco"}><Letra texto={t || "Tu mensaje va aquí"} /></div>
        <div className="fondo">{children}</div>
      </div>
      <form className="probar" onSubmit={(e) => { e.preventDefault(); setDedicatoria(t.trim()); document.getElementById("tortas")?.scrollIntoView(); }}>
        <label htmlFor="dedica">Escribe tu dedicatoria y mírala en la tapa</label>
        <div><input id="dedica" value={t} maxLength={60} onChange={(e) => setT(e.target.value)} autoComplete="off" /><button className="boton">Usar en mi torta</button></div>
      </form>
    </div>
  );
}
