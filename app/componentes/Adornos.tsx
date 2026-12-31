// Adornos dibujados para DaleTec (no son imágenes de terceros)

// Línea con volutas bajo los títulos
export function Adorno({ className = "" }: { className?: string }) {
  return (
    <svg className={`adorno ${className}`} viewBox="0 0 160 20" aria-hidden="true">
      <path d="M8 10h56M96 10h56" />
      <path d="M64 10c4-7 12-7 12 0s-8 7-8 0M96 10c-4-7-12-7-12 0s8 7 8 0" />
      <path d="M80 4l5 6-5 6-5-6z" />
      <path d="M8 10c-4 0-6-3-4-5s5 0 4 3M152 10c4 0 6-3 4-5s-5 0-4 3" />
    </svg>
  );
}

// Espiga de trigo, como la del logo
export function Espiga({ className = "" }: { className?: string }) {
  return (
    <svg className={`espiga ${className}`} viewBox="0 0 64 40" aria-hidden="true">
      <path d="M4 36C22 30 38 20 58 6" />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 16 + i * 8.6, y = 30 - i * 5.6;
        return <g key={i}><path d={`M${x} ${y}c-2-6 0-10 5-12 1 5-1 9-5 12z`} /><path d={`M${x} ${y}c6 1 10-1 12-6-5-1-9 1-12 6z`} /></g>;
      })}
    </svg>
  );
}

const ICONOS = {
  lugar: <><path d="M12 21s-7-6.3-7-11.5a7 7 0 0 1 14 0C19 14.7 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.6" /></>,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  chat: <><path d="M4.5 19.5l1.2-3.6A8 8 0 1 1 9 19z" /><path d="M9 10.5c.5 2 2.3 3.8 4.5 4.5l1.3-1.3 2 .8" /></>,
  bolsa: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
};
export function Icono({ de }: { de: keyof typeof ICONOS }) {
  return <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">{ICONOS[de]}</svg>;
}
