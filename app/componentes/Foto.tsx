import fotos from "@/lib/fotos.json";
import type { Tipo } from "@/lib/tipos";

const DIBUJO: Record<Tipo, React.ReactNode> = {
  torta: <><path d="M8 40h48v14H8z" /><path d="M14 26h36v14H14z" /><path d="M14 33c4 4 8 4 12 0s8-4 12 0 8 4 12 0M32 26V16" /><path d="M32 8c3 4 3 6 0 8-3-2-3-4 0-8z" /></>,
  bocadito: <><path d="M6 48h52l-5 8H11z" /><path d="M10 48a8 8 0 0 1 16 0M24 48a8 8 0 0 1 16 0M38 48a8 8 0 0 1 16 0M17 41a8 8 0 0 1 16 0M31 41a8 8 0 0 1 16 0" /></>,
  vitrina: <><path d="M8 40c0-12 11-20 24-20s24 8 24 20c0 5-4 8-9 8H17c-5 0-9-3-9-8z" /><path d="M20 26l6 10M30 23l6 11M41 24l5 9" /></>,
};
// Muestra la foto que le pasen o public/fotos/<clave>.jpg si existe. Si no, deja reservado el espacio.
export default function Foto({ clave, nombre, tipo, corta, foto }: { clave: string; nombre: string; tipo: Tipo; corta?: boolean; foto?: string }) {
  const src = foto ?? (fotos as Record<string, string>)[clave];
  return (
    <span className={`foto${src ? "" : " vacia"}`}>
      {src ? <img src={src} alt={nombre} loading="lazy" /> : <><svg viewBox="0 0 64 64" aria-hidden="true">{DIBUJO[tipo]}</svg>{!corta && <small>Aquí va la foto</small>}</>}
    </span>
  );
}
