"use client";
import { useEffect, useRef } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { AvisoMuestra, Cabecera } from "./Marco";
import { Sube, Titulo, useQuieto } from "./Mueve";

// La foto que flota en la portada de Inicio. Para cambiarla, reemplaza el archivo y ajusta su tamaño real y su descripción.
// Debe ser un PNG o WEBP con fondo transparente.
export const PORTADA = {
  src: "/fotos/paginas/portada.webp",
  ancho: 483,
  alto: 462,
  alt: "Brownie decorado de Adrianito, con grageas, confites amarillos y corazones dorados",
};

// Perlas doradas alrededor: posición en %, tamaño en px y cuánto se mueven con el mouse (profundidad)
const PERLAS: [number, number, number, number, number][] = [[6, 18, 16, 1.4, 0], [92, 12, 11, 0.8, -1.5], [2, 70, 10, 0.6, -3], [96, 64, 18, 1.6, -2], [78, 2, 8, 0.5, -4], [18, 92, 12, 1.1, -1], [86, 94, 9, 0.7, -5]];

function Perla({ x, y, t, hondo, demora, sx, sy }: { x: number; y: number; t: number; hondo: number; demora: number; sx: MotionValue<number>; sy: MotionValue<number> }) {
  const dx = useTransform(sx, [-1, 1], [-26 * hondo, 26 * hondo]), dy = useTransform(sy, [-1, 1], [-18 * hondo, 18 * hondo]);
  return <motion.span className="perla" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, width: t, height: t, x: dx, y: dy, animationDelay: `${demora}s` }} />;
}

/** Portada de Inicio: la torta flota al centro y gira en 3D con el mouse, con el dedo o al bajar. */
export default function PortadaTorta({ muestra = true }: { muestra?: boolean }) {
  const ref = useRef<HTMLElement>(null), quieto = useQuieto();
  const px = useMotionValue(0), py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 70, damping: 16 }), sy = useSpring(py, { stiffness: 70, damping: 16 });
  const giroY = useTransform(sx, [-1, 1], [-18, 18]), giroX = useTransform(sy, [-1, 1], [11, -11]);
  // Brillo que sigue al mouse sobre la cobertura
  const bx = useTransform(sx, [-1, 1], [15, 85]), by = useTransform(sy, [-1, 1], [10, 70]);
  const brillo = useMotionTemplate`radial-gradient(circle at ${bx}% ${by}%, rgba(255,236,214,.5), rgba(255,236,214,0) 42%)`;
  // Al bajar, la torta se recuesta, se aleja y el texto se va
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const recuesta = useTransform(p, [0, 1], [0, 28]), aleja = useTransform(p, [0, 1], [1, 0.8]), baja = useTransform(p, [0, 1], [0, 90]);
  const textoSube = useTransform(p, [0, 1], [0, -70]), textoOp = useTransform(p, [0, 0.55], [1, 0]);

  // En celulares no hay mouse: la torta se mece sola de lado a lado para que se note el volumen
  useEffect(() => {
    if (quieto || matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const a = animate(px, [-0.7, 0.7], { duration: 4.5, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" });
    return () => a.stop();
  }, [quieto, px]);

  const mover = (e: React.PointerEvent) => {
    if (quieto || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1); py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const soltar = () => { if (matchMedia("(hover: hover) and (pointer: fine)").matches) { px.set(0); py.set(0); } };

  return (
    <>
      {muestra && <AvisoMuestra />}
      <section ref={ref} className="portada-torta" onPointerMove={mover} onPointerLeave={soltar} style={{ "--proporcion": PORTADA.ancho / PORTADA.alto } as React.CSSProperties}>
        <Cabecera muestra={false} sobreFoto />
        <div className="pt-centro">
          <motion.div style={quieto ? { y: 0, opacity: 1 } : { y: textoSube, opacity: textoOp }}>
            <Titulo como="h1" className="deco" texto="Tortas y bocaditos por encargo en Huancayo" alCargar />
          </motion.div>

          <div className="pt-escena">
            {PERLAS.map(([x, y, t, hondo, demora], i) => <Perla key={i} x={x} y={y} t={t} hondo={quieto ? 0 : hondo} demora={demora} sx={sx} sy={sy} />)}
            <motion.div style={quieto ? { rotateX: 0, scale: 1, y: 0 } : { rotateX: recuesta, scale: aleja, y: baja, transformPerspective: 1100 }}>
              <motion.div style={quieto ? { rotateX: 0, rotateY: 0 } : { rotateX: giroX, rotateY: giroY, transformPerspective: 900 }}>
                <motion.div initial={{ opacity: 0, y: 50, scale: 0.88 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1.2, delay: 0.35, ease: [0.22, 0.75, 0.2, 1] }}>
                  <div className="pt-mece">
                    <img className="pt-foto" src={PORTADA.src} width={PORTADA.ancho} height={PORTADA.alto} alt={PORTADA.alt} fetchPriority="high" />
                    {!quieto && <motion.span className="pt-brillo" aria-hidden="true" style={{ backgroundImage: brillo, WebkitMaskImage: `url(${PORTADA.src})`, maskImage: `url(${PORTADA.src})` }} />}
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
            <span className="pt-sombra" aria-hidden="true" />
          </div>

          <motion.div className="pt-pie" style={quieto ? { opacity: 1 } : { opacity: textoOp }}>
            <Sube alCargar demora={0.9} como="p">Elige en la web, deja tu adelanto por Yape y recoge en la tienda el día que lo necesitas.</Sube>
            <Sube alCargar demora={1.05} className="acciones"><a className="boton redondo grande" href="#tortas">Ver tortas</a><a className="boton claro redondo grande" href="#bocaditos">Ver bocaditos</a></Sube>
          </motion.div>
        </div>
      </section>
    </>
  );
}
