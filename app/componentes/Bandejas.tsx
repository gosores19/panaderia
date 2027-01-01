"use client";
import { useRef } from "react";
import { motion, useMotionTemplate, useScroll, useTransform, type MotionValue } from "motion/react";
import { Titulo, useQuieto } from "./Mueve";

type Bandeja = { src: string; nombre: string; alt: string };
const B = (archivo: string, nombre: string, alt: string): Bandeja => ({ src: `/fotos/bocaditos/${archivo}.webp`, nombre, alt });

// Fotos de bocaditos que pasó Gabriel (public/fotos/bocaditos). Por ahora solo se muestran en Productos.
export const BANDEJAS: Bandeja[][] = [
  [
    B("tartaletas-merengue", "Tartaletas de merengue", "Bandeja rectangular llena de tartaletas con merengue en pirotines"),
    B("triples", "Sándwiches triples", "Fuente con mini sándwiches triples de pan blanco"),
    B("alfajores-corazon", "Alfajores de corazón", "Fuente con alfajores en forma de corazón espolvoreados con azúcar en polvo"),
    B("mini-hamburguesas", "Mini hamburguesas", "Fuente con mini hamburguesas con lechuga y papitas al hilo, sujetas con palitos"),
    B("alfajores", "Alfajores redondos", "Fuente con alfajores redondos rellenos y cubiertos de azúcar en polvo"),
    B("tartaletas-maracuya", "Tartaletas de maracuyá", "Fuente con tartaletas de maracuyá con pepitas, en pirotines"),
  ],
  [
    B("empanaditas", "Empanaditas", "Bandeja con empanaditas doradas al horno"),
    B("galletas-mermelada", "Galletas de corazón con mermelada", "Fuente con galletas rellenas con un corazón de mermelada roja"),
    B("bocaditos-horneados", "Bocaditos horneados", "Bandeja con bocaditos de masa horneados, dorados y en filas"),
    B("tartaletas-maracuya-bandeja", "Tartaletas de maracuyá en bandeja", "Bandeja rectangular con tartaletas de maracuyá ordenadas en filas"),
    B("panecillos-rellenos", "Panecillos rellenos", "Fuente con panecillos rellenos con lechuga"),
    B("bocaditos-alargados", "Bocaditos alargados", "Fuente con bocaditos alargados de masa dorada con hierbas encima"),
  ],
];

// Foto de cada producto de la carta que tiene una de estas fotos (por su clave)
export const FOTOS_CARTA: Record<string, string> = {
  alfajores: "/fotos/bocaditos/alfajores.webp",
  "galletas-mermelada": "/fotos/bocaditos/galletas-mermelada.webp",
  tartaletas: "/fotos/bocaditos/tartaletas-maracuya.webp",
  empanaditas: "/fotos/bocaditos/empanaditas.webp",
  triples: "/fotos/bocaditos/triples.webp",
  petipanes: "/fotos/bocaditos/panecillos-rellenos.webp",
};

function Fila({ fila, p, haciaLaDerecha, quieto }: { fila: Bandeja[]; p: MotionValue<number>; haciaLaDerecha: boolean; quieto: boolean }) {
  // La fila es más ancha que la pantalla: al bajar se corre de un borde al otro
  const avance = useTransform(p, [0, 1], haciaLaDerecha ? [1, 0] : [0, 1]);
  const x = useMotionTemplate`calc((100vw - 100%) * ${avance})`;
  return (
    <motion.ul className="bandejas-fila" style={quieto ? { x: 0 } : { x }}>
      {fila.map((b) => (
        <li key={b.src}>
          <figure><img src={b.src} alt={b.alt} width={800} height={800} loading="lazy" /><figcaption>{b.nombre}</figcaption></figure>
        </li>
      ))}
    </motion.ul>
  );
}

/** Dos filas de bandejas que se cruzan al bajar por la página. */
export default function Bandejas() {
  const ref = useRef<HTMLElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return (
    <section ref={ref} className={`bandejas-galeria${quieto ? " quieta" : ""}`} aria-labelledby="titulo-bandejas">
      <div className="ancho"><Titulo className="deco" texto="Así salen nuestras bandejas" id="titulo-bandejas" /></div>
      <Fila fila={BANDEJAS[0]} p={p} haciaLaDerecha={false} quieto={quieto} />
      <Fila fila={BANDEJAS[1]} p={p} haciaLaDerecha quieto={quieto} />
    </section>
  );
}
