// El brownie decorado de la casa: ocho porciones con grageas, confites y corazones dorados.
const R = 150;
const polar = (r: number, g: number) => { const a = (g * Math.PI) / 180; return [(r * Math.cos(a)).toFixed(1), (r * Math.sin(a)).toFixed(1)]; };
let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
const perlas = Array.from({ length: 46 }, () => [(azar() * 40).toFixed(1), (azar() * 40).toFixed(1)]);
const grageas = Array.from({ length: 26 }, () => [(azar() * 44).toFixed(1), (azar() * 44).toFixed(1), Math.round(azar() * 180)]);

export default function Torta() {
  return (
    <svg className="torta" viewBox="-160 -160 320 320" role="img" aria-label="Brownie de ocho porciones decorado con grageas, confites amarillos y corazones dorados">
      <defs>
        <pattern id="perlas" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#5a3426" />{perlas.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.3" fill={i % 5 ? "#fff" : "#d9d5d2"} />)}</pattern>
        <pattern id="grageas" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#4a261b" />{grageas.map(([x, y, g], i) => <rect key={i} x={x} y={y} width="10" height="2.6" rx="1.3" fill={i % 4 ? "#fff" : "#e4e0dc"} transform={`rotate(${g} ${x} ${y})`} />)}</pattern>
      </defs>
      <circle r="157" fill="#2c130d" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = i * 45 - 90, [x1, y1] = polar(R, a), [x2, y2] = polar(R, a + 45), t = i % 4;
        return <g key={i}>
          <path d={`M0 0 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}Z`} fill={t === 0 ? "#3a1a12" : t === 1 ? "url(#grageas)" : t === 2 ? "#40190f" : "url(#perlas)"} stroke="#2c130d" strokeWidth="3" />
          {t === 0 && [[52, 22], [82, 12], [82, 33], [112, 8], [112, 23], [112, 38], [136, 15], [136, 31]].map(([r, g], j) => { const [x, y] = polar(r, a + g); return <circle key={j} cx={x} cy={y} r="8.5" fill="#ffd21f" stroke="#e0ab00" />; })}
          {t === 2 && [56, 84, 112, 138].flatMap((r, f) => Array.from({ length: 2 + f * 2 }, (_, j) => { const n = 2 + f * 2, g = 5 + (35 * (j + 0.5)) / n, [x, y] = polar(r, a + g); return f % 2 ? <circle key={`${f}${j}`} cx={x} cy={y} r="4" fill="#d9952a" /> : <path key={`${f}${j}`} transform={`translate(${x} ${y}) rotate(${a + g + 90}) scale(.62)`} d="M0 8C-12-1-8-9-3-8c2 0 3 2 3 3 0-1 1-3 3-3 5-1 9 7-3 16z" fill="#f2c25b" />; }))}
        </g>;
      })}
    </svg>
  );
}
