"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Cantidad } from "../componentes/Elegir";
import { Cabecera, Pie } from "../componentes/Marco";
import { useCarrito } from "@/lib/carrito";
import { llamar, subirFoto } from "@/lib/datos";
import type { PedidoCliente, Web } from "@/lib/tipos";
import { contar, diaSemana, fecha, hora12, redondo, soles } from "@/lib/util";

type Dia = { fecha: string; motivo: string | null; horas: number[] | null };

function Calendario({ dias, elegido, elegir }: { dias: Dia[]; elegido: string; elegir: (d: Dia) => void }) {
  const [porque, setPorque] = useState("");
  return (
    <div className="calendario">
      <div className="semana" aria-hidden="true">{["lun", "mar", "mié", "jue", "vie", "sáb", "dom"].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="dias">
        {dias.map((d, i) => (
          <button type="button" key={d.fecha} style={i === 0 ? { gridColumnStart: diaSemana(d.fecha) + 1 } : undefined} aria-pressed={elegido === d.fecha} aria-disabled={Boolean(d.motivo)} aria-label={`${fecha(d.fecha)}${d.motivo ? `. ${d.motivo}` : ""}`}
            onClick={() => { if (d.motivo) setPorque(`${fecha(d.fecha)}: ${d.motivo}`); else { setPorque(""); elegir(d); } }}>
            {Number(d.fecha.slice(8))}{(i === 0 || d.fecha.endsWith("-01")) && <small>{fecha(d.fecha, { month: "short" })}</small>}
          </button>
        ))}
      </div>
      <p className="porque" role="status">{porque}</p>
    </div>
  );
}

export default function Pedido() {
  const { items, listo, cambiar, quitar, vaciar } = useCarrito(), ir = useRouter();
  const [w, setW] = useState<Web | null>(null), [dias, setDias] = useState<Dia[]>([]), [dia, setDia] = useState(""), [hora, setHora] = useState<number | null>(null);
  const [nombre, setNombre] = useState(""), [cel, setCel] = useState(""), [nota, setNota] = useState(""), [error, setError] = useState(""), [enviando, setEnviando] = useState(false), [retirados, setRetirados] = useState("");
  const c = useMemo(() => contar(items), [items]);
  useEffect(() => { llamar<Web>("web").then(setW).catch((e) => setError(e.message)); try { const u = JSON.parse(localStorage.getItem("panaderia-ultimo") ?? "null"); if (u) { setNombre(u.nombre ?? ""); setCel(u.celular ?? ""); } } catch {} }, []);
  // El catálogo pudo cambiar desde que se armó el pedido: precios al día y fuera lo que ya no se vende
  useEffect(() => {
    if (!w || !listo) return;
    const vivos = new Map(w.catalogo.flatMap((k) => k.productos.flatMap((p) => p.variantes.map((v) => [v.id, p.a_cotizar ? null : v.precio] as const))));
    for (const i of items) { if (!vivos.has(i.variante)) { quitar(i.k); setRetirados(i.nombre); } else if (vivos.get(i.variante) !== i.precio) cambiar(i.k, { precio: vivos.get(i.variante)! }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, listo]);
  useEffect(() => {
    if (!listo || !(c.tortas + c.bocaditos)) return;
    let vigente = true;
    llamar<Dia[]>("dias", c).then((d) => { if (!vigente) return; setDias(d); const e = d.find((x) => x.fecha === dia); if (!e?.horas) { setDia(""); setHora(null); } else if (hora != null && !e.horas.includes(hora)) setHora(null); }).catch((e) => setError(e.message));
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, c.tortas, c.bocaditos]);

  const cotizar = items.some((i) => i.precio == null), total = redondo(items.reduce((s, i) => s + (i.precio ?? 0) * i.cantidad, 0)), horas = dias.find((d) => d.fecha === dia)?.horas ?? [];
  const pct = w?.negocio.adelanto_pct ?? 50, adelanto = Math.min(total, Math.ceil((total * pct) / 100));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!dia || hora == null) return setError("Elige el día y la hora de recojo.");
    setEnviando(true);
    try {
      const r = await llamar<PedidoCliente & { id: string }>("pedir", { nombre, celular: cel, nota, fecha: dia, hora, items: items.map(({ variante, cantidad, sabor, dedicatoria, detalle }) => ({ variante, cantidad, sabor, dedicatoria, detalle })) });
      let foto = "";
      for (const [n, i] of items.entries()) if (i.foto) await subirFoto(r.id, r.items[n].id, i.foto).catch(() => { foto = "&foto=0"; });
      try { localStorage.setItem("panaderia-ultimo", JSON.stringify({ codigo: r.codigo, celular: cel, nombre })); } catch {}
      vaciar(); ir.push(`/mi-pedido?nuevo=1${foto}`);
    } catch (x: any) { setError(x.message); setEnviando(false); }
  };

  return (
    <>
      <Cabecera muestra={w?.negocio.muestra ?? true} />
      <main className="ancho pagina">
        <h1>Tu pedido</h1>
        {retirados && <p className="nota">Quitamos {retirados} porque ya no está disponible.</p>}
        {listo && !items.length ? <div className="vacio"><p>Todavía no agregaste nada.</p><Link className="boton" href="/#tortas">Ver tortas y bocaditos</Link></div> : (
          <form className="pedido" onSubmit={enviar}>
            <div>
              <section>
                <ul className="lineas">{items.map((i) => (
                  <li key={i.k}>
                    {i.foto && <img src={i.foto} alt="Foto de referencia" />}
                    <div><strong>{i.nombre}</strong><p>{[i.varianteNombre, i.sabor].filter(Boolean).join(", ")}</p>{i.dedicatoria && <p>Dice: “{i.dedicatoria}”</p>}{i.detalle && <p>{i.detalle}</p>}
                      <div className="linea-pie"><Cantidad valor={i.cantidad} cambiar={(n) => cambiar(i.k, { cantidad: n })} nombre={i.nombre} /><button type="button" className="enlace" onClick={() => quitar(i.k)}>Quitar</button></div></div>
                    <b>{i.precio == null ? "Por cotizar" : soles(redondo(i.precio * i.cantidad))}</b>
                  </li>))}</ul>
                <Link href="/#bocaditos" className="enlace">Agregar otro producto</Link>
              </section>
              <section><h2>Día de recojo</h2>
                {dias.length ? <Calendario dias={dias} elegido={dia} elegir={(d) => { setDia(d.fecha); if (hora != null && !d.horas?.includes(hora)) setHora(null); }} /> : <p>Cargando el calendario…</p>}
                {dia && <fieldset><legend>Hora de recojo del {fecha(dia)}</legend><div className="opciones horas">{horas.map((h) => <label key={h}><input type="radio" name="hora" checked={hora === h} onChange={() => setHora(h)} /><span>{hora12(h)}</span></label>)}</div></fieldset>}
              </section>
              <section><h2>Quién recoge</h2>
                <div className="dos"><label className="campo">Nombre y apellido<input required minLength={3} maxLength={80} autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
                  <label className="campo">Celular con WhatsApp<input required inputMode="tel" autoComplete="tel-national" value={cel} onChange={(e) => setCel(e.target.value)} placeholder="9 dígitos" /></label></div>
                <label className="campo">Nota para la panadería <i>opcional</i><textarea rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} /></label>
              </section>
            </div>
            <aside className="resumen">
              <h2>Resumen</h2>
              {cotizar ? <><p>Tu pedido tiene una torta personalizada. La panadería te pasa el precio y recién ahí dejas el adelanto.</p>{total > 0 && <dl><div><dt>Lo demás suma</dt><dd>{soles(total)}</dd></div></dl>}</>
                : <dl><div><dt>Total</dt><dd>{soles(total)}</dd></div><div className="fuerte"><dt>Adelanto por Yape</dt><dd>{soles(adelanto)}</dd></div><div><dt>Pagas al recoger</dt><dd>{soles(redondo(total - adelanto))}</dd></div></dl>}
              {dia && hora != null && <p>Recoges el {fecha(dia)} a las {hora12(hora)}</p>}
              {error && <p className="error" role="alert">{error}</p>}
              <button className="boton grande" disabled={enviando}>{enviando ? "Enviando…" : cotizar ? "Pedir precio" : "Enviar pedido"}</button>
            </aside>
          </form>)}
      </main>
      <Pie negocio={w?.negocio ?? null} />
    </>
  );
}
