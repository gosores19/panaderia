"use client";
import Link from "next/link";
import { useState } from "react";
import { Adorno, Icono } from "./Adornos";
import { Pie } from "./Marco";
import { Flota, Inclina, Sube, Titulo } from "./Mueve";
import { NEGOCIO } from "@/lib/negocio";
import type { Web } from "@/lib/tipos";
import { useWeb } from "@/lib/useWeb";
import { celular, enlaceWhatsApp, hora12 } from "@/lib/util";

const MOTIVOS = ["Una consulta", "Un pedido para un evento", "Una torta personalizada", "Otro tema"];

export default function Contacto({ inicial }: { inicial: Web | null }) {
  const { w } = useWeb(inicial), n = w?.negocio ?? null;
  const [f, setF] = useState({ nombre: "", motivo: MOTIVOS[0], mensaje: "" }), [error, setError] = useState("");
  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.nombre.trim().length < 3) return setError("Escribe tu nombre.");
    if (f.mensaje.trim().length < 5) return setError("Cuéntanos en qué te ayudamos.");
    setError("");
    window.open(enlaceWhatsApp(n?.whatsapp, `Hola, soy ${f.nombre.trim()}. Les escribo por ${f.motivo.toLowerCase()}:\n${f.mensaje.trim()}`), "_blank", "noopener");
  };
  return (
    <>
      <main className="ancho contacto con-flotantes">
        <Flota className="f-brownie-contacto" src="/fotos/paginas/flota-brownie.webp" sube={120} gira={18} angulo={-12} />
        <Flota className="f-choco-contacto" src="/fotos/paginas/flota-galleta-chocolate.webp" sube={150} gira={22} angulo={16} />
        <section className="datos">
          <Sube como="p" className="rojo-suave">Estamos para ayudarte</Sube>
          <Sube demora={0.1}><Adorno /></Sube>
          <Titulo className="deco rojo" texto="Datos de contacto" />
          <ul>
            <Sube como="li" demora={0.1}><Icono de="lugar" /><div><strong>Dirección</strong><span>{n?.direccion ?? "Dirección por confirmar"}, {NEGOCIO.ciudad}</span></div></Sube>
            <Sube como="li" demora={0.2}><Icono de="reloj" /><div><strong>Horario de atención</strong><span>{n ? `De ${hora12(n.abre)} a ${hora12(n.cierra)}` : "Por confirmar"}</span></div></Sube>
            <Sube como="li" demora={0.3}><Icono de="chat" /><div><strong>WhatsApp</strong>{n?.whatsapp ? <a href={enlaceWhatsApp(n.whatsapp, "Hola, les escribo desde la web.")} target="_blank" rel="noreferrer">{celular(n.whatsapp)}</a> : <span>Número por confirmar</span>}</div></Sube>
            <Sube como="li" demora={0.4}><Icono de="bolsa" /><div><strong>¿Ya hiciste un pedido?</strong><Link href="/mi-pedido">Consulta cómo va</Link></div></Sube>
          </ul>
        </section>
        <Inclina>
        <form className="formulario" onSubmit={enviar}>
          <h2>Escríbenos</h2>
          <p>Al enviar se abre WhatsApp con tu mensaje listo.</p>
          <label className="campo">Tu nombre<input value={f.nombre} maxLength={80} autoComplete="name" onChange={(e) => setF({ ...f, nombre: e.target.value })} /></label>
          <label className="campo">Te escribo por<select value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })}>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="campo">Mensaje<textarea rows={5} maxLength={600} value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton redondo grande">Enviar por WhatsApp</button>
        </form>
        </Inclina>
      </main>
      <Pie negocio={n} />
    </>
  );
}
