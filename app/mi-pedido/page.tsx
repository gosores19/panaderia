"use client";
import { useCallback, useEffect, useState } from "react";
import { Cabecera, Pie } from "../componentes/Marco";
import { alCambiar, llamar } from "@/lib/datos";
import type { Estado, Negocio, PedidoCliente, Web } from "@/lib/tipos";
import { celular, enlaceWhatsApp, fecha, hora12, linea, momento, redondo, soles } from "@/lib/util";

const PASOS: [string, Estado[]][] = [["Recibido", ["por_cotizar", "por_confirmar"]], ["Confirmado", ["confirmado"]], ["En preparación", ["preparando"]], ["Listo", ["listo"]], ["Entregado", ["entregado"]]];
const TITULO: Record<Estado, string> = {
  por_cotizar: "Estamos viendo el precio de tu pedido", por_confirmar: "Falta tu adelanto para confirmar", confirmado: "Tu pedido está confirmado", preparando: "Estamos preparando tu pedido",
  listo: "Tu pedido está listo para recoger", entregado: "Pedido entregado", cancelado: "Este pedido se canceló",
};

function mensaje(p: PedidoCliente) {
  return [`Hola, soy ${p.nombre}. Hice el pedido ${p.codigo} en la web:`, ...p.items.map((i) => `- ${linea(i)}${i.dedicatoria ? `. Dice: "${i.dedicatoria}"` : ""}`), `Recojo: ${fecha(p.fecha)}, ${hora12(p.hora)}`,
    p.estado === "por_cotizar" ? "Quedo atento al precio." : p.estado === "por_confirmar" ? `Total: ${soles(p.total)}. Adelanto: ${soles(p.adelanto)}. Te envío la captura del Yape.` : ""].filter(Boolean).join("\n");
}

function Pagar({ p, n, alInformar }: { p: PedidoCliente; n: Negocio; alInformar: (op: string) => Promise<void> }) {
  const [op, setOp] = useState(""), [error, setError] = useState("");
  return (
    <section className="pagar">
      <p className="monto">Yapea <b>{soles(p.adelanto)}</b>{n.yape_numero ? <> al <b>{celular(n.yape_numero)}</b>{n.yape_titular && <>, a nombre de {n.yape_titular}</>}</> : null}</p>
      {!n.yape_numero && <p className="nota">Aquí aparecerá el número de Yape cuando la panadería lo registre.</p>}
      {p.operacion ? <p>Avisaste tu pago con la operación <b>{p.operacion}</b>. La panadería lo revisará y te confirmará.</p> : <>
        {p.vence_en && <p>Guardamos tu cupo hasta {momento(p.vence_en)}.</p>}
        <form onSubmit={async (e) => { e.preventDefault(); setError(""); try { await alInformar(op); } catch (x: any) { setError(x.message); } }}>
          <label className="campo">Número de operación de tu Yape<input inputMode="numeric" value={op} maxLength={20} onChange={(e) => setOp(e.target.value)} /></label><button className="boton claro">Ya yapeé</button>
        </form>{error && <p className="error" role="alert">{error}</p>}</>}
    </section>
  );
}

export default function MiPedido() {
  const [n, setN] = useState<Negocio | null>(null), [p, setP] = useState<PedidoCliente | null>(null), [codigo, setCodigo] = useState(""), [cel, setCel] = useState(""), [error, setError] = useState(""), [buscado, setBuscado] = useState(false), [q, setQ] = useState({ nuevo: false, foto: true });
  const consultar = useCallback((c: string, t: string) => llamar<PedidoCliente>("consultar", { codigo: c, celular: t }), []);
  useEffect(() => {
    const s = new URLSearchParams(location.search); setQ({ nuevo: s.has("nuevo"), foto: s.get("foto") !== "0" });
    llamar<Web>("web").then((w) => setN(w.negocio)).catch(() => {});
    let u: any = null; try { u = JSON.parse(localStorage.getItem("panaderia-ultimo") ?? "null"); } catch {}
    if (!u?.codigo) { setBuscado(true); return; }
    setCodigo(u.codigo); setCel(u.celular);
    consultar(u.codigo, u.celular).then(setP).catch(() => {}).finally(() => setBuscado(true));
  }, [consultar]);
  useEffect(() => {
    if (!p || ["entregado", "cancelado"].includes(p.estado)) return;
    const ver = () => { if (!document.hidden) consultar(p.codigo, cel).then(setP).catch(() => {}); };
    const t = setInterval(ver, 45000), no = alCambiar(ver); document.addEventListener("visibilitychange", ver);
    return () => { clearInterval(t); no(); document.removeEventListener("visibilitychange", ver); };
  }, [p, cel, consultar]);
  const paso = p ? PASOS.findIndex(([, e]) => e.includes(p.estado)) : -1, saldo = p?.total != null ? redondo(p.total - p.pagado) : null;
  return (
    <>
      <Cabecera muestra={n?.muestra ?? true} />
      <main className="ancho pagina angosta">
        {!buscado ? <p>Buscando tu pedido…</p> : !p ? (
          <><h1>Mi pedido</h1>
            <form className="buscar" onSubmit={async (e) => { e.preventDefault(); setError(""); try { setP(await consultar(codigo, cel)); try { localStorage.setItem("panaderia-ultimo", JSON.stringify({ codigo, celular: cel })); } catch {} } catch (x: any) { setError(x.message); } }}>
              <label className="campo">Código del pedido<input required value={codigo} maxLength={8} autoCapitalize="characters" autoComplete="off" onChange={(e) => setCodigo(e.target.value)} /></label>
              <label className="campo">Últimos 4 dígitos de tu celular<input required inputMode="numeric" value={cel} maxLength={12} onChange={(e) => setCel(e.target.value)} /></label>
              <button className="boton grande">Buscar pedido</button>{error && <p className="error" role="alert">{error}</p>}
            </form></>
        ) : (
          <><p className="codigo">Pedido {p.codigo}</p><h1>{p.estado === "por_confirmar" && p.operacion ? "Estamos revisando tu Yape" : TITULO[p.estado]}</h1>
            {!q.foto && <p className="nota">Tu foto de referencia no se pudo subir. Envíala por WhatsApp junto con tu pedido.</p>}
            {p.estado === "cancelado" ? <p>{p.motivo}.</p> : <ol className="avance">{PASOS.map(([t], i) => <li key={t} data-hecho={i <= paso} aria-current={i === paso ? "step" : undefined}>{t}</li>)}</ol>}
            {p.estado === "por_cotizar" && <p>Envíanos el resumen por WhatsApp. Cuando tengamos el precio, aparecerá aquí con el monto del adelanto.</p>}
            {p.estado === "por_confirmar" && n && <Pagar p={p} n={n} alInformar={async (op) => { setP(await llamar("informar_adelanto", { codigo: p.codigo, celular: cel, operacion: op })); }} />}
            {["por_cotizar", "por_confirmar"].includes(p.estado) && <a className="boton grande" target="_blank" rel="noreferrer" href={enlaceWhatsApp(n?.whatsapp, mensaje(p))}>{p.estado === "por_cotizar" ? "Enviar resumen por WhatsApp" : "Enviar captura por WhatsApp"}</a>}
            <section className="recibo"><h2>Recojo el {fecha(p.fecha)}, {hora12(p.hora)}</h2>
              <ul>{p.items.map((i) => <li key={i.id}><span>{linea(i)}{i.dedicatoria && <small>Dice: “{i.dedicatoria}”</small>}{i.con_foto && <small>Con foto de referencia</small>}</span><b>{i.precio == null ? "Por cotizar" : soles(redondo(i.precio * i.cantidad))}</b></li>)}</ul>
              {p.total != null && <dl><div><dt>Total</dt><dd>{soles(p.total)}</dd></div><div><dt>Pagado</dt><dd>{soles(p.pagado)}</dd></div><div className="fuerte"><dt>Saldo</dt><dd>{soles(saldo)}</dd></div></dl>}
            </section>
            <button className="enlace" onClick={() => { setP(null); setCodigo(""); setCel(""); setQ({ nuevo: false, foto: true }); }}>Consultar otro pedido</button></>
        )}
      </main>
      <Pie negocio={n} />
    </>
  );
}
