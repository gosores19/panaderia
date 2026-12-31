"use client";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Adorno } from "./Adornos";
import { AvisoMuestra, Cabecera } from "./Marco";
import { Sube, Titulo, useQuieto } from "./Mueve";

// Portada de las páginas internas: foto oscura a lo ancho, título decorativo a la izquierda.
// Al bajar, la foto se queda atrás y se acerca, y el texto sube y se desvanece.
export function PortadaInterior({ titulo, bajada, foto, enfoque = "center", muestra = true }: { titulo: string; bajada: string; foto: string; enfoque?: string; muestra?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fotoY = useTransform(p, [0, 1], ["0%", "22%"]), fotoEscala = useTransform(p, [0, 1], [1, 1.1]);
  const textoY = useTransform(p, [0, 1], [0, -90]), textoOp = useTransform(p, [0, 0.75], [1, 0]);
  return (
    <>
      {muestra && <AvisoMuestra />}
      <div ref={ref} className="portada-interior">
        <motion.div className="pi-capas" style={quieto ? { y: 0, scale: 1 } : { y: fotoY, scale: fotoEscala }}>
          <img className="pi-fondo" src={foto} alt="" aria-hidden="true" />
          <img className="pi-foto" src={foto} alt="" aria-hidden="true" style={{ objectPosition: enfoque }} />
        </motion.div>
        <Cabecera muestra={false} sobreFoto />
        <motion.div className="ancho pi-texto" style={quieto ? { y: 0, opacity: 1 } : { y: textoY, opacity: textoOp }}>
          <Titulo como="h1" className="deco" texto={titulo} alCargar />
          <Sube alCargar demora={0.55}><Adorno /></Sube>
          <Sube alCargar demora={0.7} como="p">{bajada}</Sube>
        </motion.div>
      </div>
    </>
  );
}

// Espacio para una foto que todavía no llega
export function FotoPendiente({ texto, className = "" }: { texto: string; className?: string }) {
  return <div className={`foto-pendiente ${className}`}><span>{texto}</span></div>;
}
