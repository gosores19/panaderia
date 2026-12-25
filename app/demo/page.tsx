"use client";
import { useEffect } from "react";
import { usarDemo } from "@/lib/datos";

// /demo: abre el panel con pedidos inventados, sin cuenta. Nada sale del navegador.
export default function Demo() {
  useEffect(() => { usarDemo(true); location.replace("/panel"); }, []);
  return <main className="ancho espera"><p>Abriendo la demostración…</p></main>;
}
