"use client";
// Movimiento al bajar por la página, con la misma técnica que la web de DaleTec (Motion).
// Solo se mueven transform y opacity, que son lo más liviano para el navegador.
// Si la persona pidió menos movimiento en su sistema, todo queda quieto.
import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";

// "Menos movimiento" se lee recién al montar, para que la primera pintura sea igual a la del servidor
export function useQuieto() {
  const pide = useReducedMotion(), [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  return montado && !!pide;
}

/** Con "menos movimiento" activado, lo que entra al aparecer solo se desvanece, sin desplazarse. */
export function Movimiento({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const SUAVE = [0.22, 0.75, 0.2, 1] as const;
const ETIQUETAS = { h1: motion.h1, h2: motion.h2, h3: motion.h3 };
const CAJAS = { div: motion.div, p: motion.p, li: motion.li };

/** Título que entra palabra por palabra, girando desde atrás hacia quien lee. */
export function Titulo({ texto, como = "h2", className = "", alCargar = false, id }: { texto: string; como?: keyof typeof ETIQUETAS; className?: string; alCargar?: boolean; id?: string }) {
  const E = ETIQUETAS[como];
  const cuando = alCargar ? { animate: "dentro" } : { whileInView: "dentro", viewport: { once: true, amount: 0.6 } };
  return (
    <E id={id} className={className} initial="fuera" {...cuando} variants={{ fuera: {}, dentro: { transition: { staggerChildren: 0.09, delayChildren: alCargar ? 0.2 : 0 } } }}>
      <span className="oculto">{texto}</span>
      {texto.split(" ").map((t, i) => (
        <span key={i} aria-hidden="true">
          <motion.span className="palabra" style={{ transformPerspective: 700 }}
            variants={{ fuera: { opacity: 0, y: "0.6em", rotateX: -80 }, dentro: { opacity: 1, y: 0, rotateX: 0, transition: { duration: 0.8, ease: SUAVE } } }}>{t}</motion.span>{" "}
        </span>
      ))}
    </E>
  );
}

/** Bloque que sube y aparece cuando llega a la pantalla. */
export function Sube({ children, como = "div", demora = 0, className, alCargar = false }: { children: React.ReactNode; como?: keyof typeof CAJAS; demora?: number; className?: string; alCargar?: boolean }) {
  const C = CAJAS[como];
  const cuando = alCargar ? { animate: { opacity: 1, y: 0 } } : { whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 } };
  return <C className={className} initial={{ opacity: 0, y: 34 }} {...cuando} transition={{ duration: 0.75, delay: demora, ease: SUAVE }}>{children}</C>;
}

/** Texto que se va encendiendo palabra por palabra mientras bajas. */
export function Frase({ texto, className }: { texto: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 0.9", "end 0.55"] });
  const palabras = texto.split(" ");
  return (
    <p ref={ref} className={className}>
      <span className="oculto">{texto}</span>
      {palabras.map((t, i) => <Luz key={i} p={p} quieto={!!quieto} a={i / palabras.length} b={(i + 1) / palabras.length}>{t}</Luz>)}
    </p>
  );
}
function Luz({ p, a, b, quieto, children }: { p: MotionValue<number>; a: number; b: number; quieto: boolean; children: string }) {
  const opacity = useTransform(p, [a, b], [0.2, 1]);
  return <><motion.span aria-hidden="true" style={quieto ? { opacity: 1 } : { opacity }}>{children}</motion.span>{" "}</>;
}

/** Bloque que llega recostado y se endereza al subir por la pantalla. */
export function Inclina({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start 0.3"] });
  const rotateX = useTransform(p, [0, 1], [30, 0]), scale = useTransform(p, [0, 1], [0.86, 1]), opacity = useTransform(p, [0, 0.4], [0.3, 1]);
  return <div ref={ref} className={`inclina ${className}`}><motion.div style={quieto ? { rotateX: 0, scale: 1, opacity: 1 } : { rotateX, scale, opacity, transformPerspective: 1300, transformOrigin: "50% 100%" }}>{children}</motion.div></div>;
}

/** Foto que se mueve más lento que la página. */
export function Paralaje({ src, alt, className = "", cuanto = 12 }: { src: string; alt: string; className?: string; cuanto?: number }) {
  const ref = useRef<HTMLDivElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(p, [0, 1], [`-${cuanto}%`, `${cuanto}%`]);
  return <div ref={ref} className={`paralaje ${className}`}><motion.img src={src} alt={alt} loading="lazy" style={quieto ? { y: 0 } : { y }} /></div>;
}

/** Columna que se desliza a otro ritmo, para que la galería se mueva al bajar. */
export function Desliza({ children, desde, hasta, className }: { children: React.ReactNode; desde: number; hasta: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(p, [0, 1], [desde, hasta]);
  return <motion.div ref={ref} className={className} style={quieto ? { y: 0 } : { y }}>{children}</motion.div>;
}

/** Foto que se acerca y se acomoda al entrar. */
export function Acerca({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(p, [0, 1], [1.25, 1]);
  return <motion.img ref={ref} src={src} alt={alt} loading="lazy" className={className} style={quieto ? { scale: 1 } : { scale }} />;
}

/** Imagen recortada que flota por encima de las secciones: sube más rápido que la página, gira un poco y se mece. */
export function Flota({ src, className = "", sube = 140, gira = 14, angulo = 0 }: { src: string; className?: string; sube?: number; gira?: number; angulo?: number }) {
  const ref = useRef<HTMLDivElement>(null), quieto = useQuieto();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(p, [0, 1], [sube, -sube]), rotate = useTransform(p, [0, 1], [angulo - gira, angulo + gira]);
  return <motion.div ref={ref} aria-hidden="true" className={`flota ${className}`} style={quieto ? { y: 0, rotate: angulo } : { y, rotate }}><img src={src} alt="" loading="lazy" /></motion.div>;
}
