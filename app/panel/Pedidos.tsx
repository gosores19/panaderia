"use client";
import { useEffect, useState } from "react";
import { ESTADO, escribir, MEDIO, ORIGEN, saldo, usePanel, Ventana } from "./nucleo";
import { esDemo, verFoto } from "@/lib/datos";
import type { Estado, Pedido } from "@/lib/tipos";
import { celular, contar, cuando, fecha, hora12, linea, mayus, momento, plural, redondo, resumen, soles } from "@/lib/util";

const GRUPOS: { id: string; nombre: string; estados: Estado[]; vacio: string }[] = [
  { id: "atender", nombre: "Por atender", estados: ["por_cotizar", "por_confirmar"], vacio: "No hay pedidos esperando precio ni adelanto." },
  { id: "pendiente", nombre: "Pendientes", estados: ["confirmado"], vacio: "No hay pedidos confirmados por empezar." },
  { id: "preparando", nombre: "En preparación", estados: ["preparando"], vacio: "Nada en preparación. Empieza uno desde Pendientes." },
  { id: "listo", nombre: "Listos", estados: ["listo"], vacio: "Todavía no hay pedidos listos para recoger." },
  { id: "entregado", nombre: "Entregados", estados: ["entregado", "cancelado"], vacio: "Aquí verás lo entregado y cancelado en los últimos 7 días." },
];

function Dinero({ p }: { p: Pedido }) {
  const s = saldo(p);
  if (p.estado === "cancelado") return p.pagado > 0 ? <span className="debe">Devolver {soles(p.pagado)}</span> : <span>Cancelado</span>;
  if (p.total == null) return <span className="debe">Poner precio</span>;
  if (p.estado === "por_confirmar") return <span className="debe">{p.operacion ? "Revisar Yape" : "Adelanto"} {soles(p.adelanto)}</span>;
  return s > 0 ? <span className="debe">Falta {soles(s)}</span> : <span className="pagado">Pagado</span>;
}

export function Pedidos() {
  const { D, abrir } = usePanel(), [g, setG] = useState("atender");
  const grupo = GRUPOS.find((x) => x.id === g)!, lista = D.pedidos.filter((p) => grupo.estados.includes(p.estado));
  if (g === "entregado") lista.reverse();
  const porDia = [...new Set(lista.map((p) => p.fecha))];
  return (
    <>
      <div className="grupos" role="group" aria-label="Estado de los pedidos">{GRUPOS.map((x) => { const n = D.pedidos.filter((p) => x.estados.includes(p.estado)).length; return <button key={x.id} aria-pressed={g === x.id} onClick={() => setG(x.id)}>{x.nombre}{x.id !== "entregado" && <b>{n}</b>}</button>; })}</div>
      {!lista.length && <p className="sin-nada">{grupo.vacio}</p>}
      {porDia.map((f) => (
        <section key={f} className="dia"><h2 className={f < D.hoy && g !== "entregado" ? "tarde" : ""}>{f < D.hoy && g !== "entregado" ? `Atrasado, ${cuando(f, D.hoy)}` : `Para ${cuando(f, D.hoy)}`}</h2>
          <ul className="fichas">{lista.filter((p) => p.fecha === f).map((p) => (
            <li key={p.id}><button onClick={() => abrir(p.id)}>
              <span className="ficha-hora">{hora12(p.hora)}</span>
              <span className="ficha-que"><strong>{p.nombre}</strong>{p.items.map((i) => <span key={i.id}>{linea(i)}</span>)}</span>
              <span className="ficha-pago"><Dinero p={p} /><small>{p.codigo}, {ORIGEN[p.origen].toLowerCase()}</small></span>
            </button></li>))}</ul>
        </section>))}
    </>
  );
}

function FotoRef({ ruta }: { ruta: string }) {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { verFoto(ruta).then(setU); }, [ruta]);
  return u ? <a href={u} target="_blank" rel="noreferrer" className="foto-ref"><img src={u} alt="Foto de referencia del cliente" /></a> : <small>Cargando la foto…</small>;
}

export function Detalle({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { D, hacer } = usePanel(), p = D.pedidos.find((x) => x.id === id);
  const [precios, setPrecios] = useState<Record<string, string>>({}), [monto, setMonto] = useState<string | null>(null), [medio, setMedio] = useState("yape"), [ocupado, setOcupado] = useState(false), [cancelar, setCancelar] = useState(false), [motivo, setMotivo] = useState("");
  if (!p) return null;
  const s = saldo(p), n = D.negocio, sugerido = p.estado === "por_confirmar" ? p.adelanto ?? 0 : s, valor = monto ?? String(sugerido);
  const correr = async (fn: string, a: Record<string, unknown>, t: string) => { setOcupado(true); const r = await hacer(fn, { pedido: p.id, ...a }, t); setOcupado(false); if (r) { setMonto(null); setCancelar(false); } return r; };
  const avanzar = (estado: Estado, t: string) => correr("avanzar", { estado }, t);
  const eseDia = contar(D.pedidos.filter((x) => x.fecha === p.fecha && x.id !== p.id && !["por_cotizar", "cancelado"].includes(x.estado)).flatMap((x) => x.items));
  const paga = n.yape_numero ? ` al ${celular(n.yape_numero)}${n.yape_titular ? ` (${n.yape_titular})` : ""}` : "";
  const texto: Partial<Record<Estado, [string, string]>> = {
    por_confirmar: ["Enviar precio y adelanto", `Hola ${p.nombre}, tu pedido ${p.codigo} para el ${fecha(p.fecha)} cuesta ${soles(p.total)}. Para confirmarlo, yapea ${soles(p.adelanto)}${paga} y envíanos la captura por aquí.`],
    confirmado: ["Avisar que está confirmado", `Hola ${p.nombre}, recibimos tu adelanto de ${soles(p.pagado)}. Tu pedido ${p.codigo} está confirmado. Te esperamos el ${fecha(p.fecha)} a las ${hora12(p.hora)}.${s > 0 ? ` Saldo al recoger: ${soles(s)}.` : ""}`],
    listo: ["Avisar que está listo", `Hola ${p.nombre}, tu pedido ${p.codigo} ya está listo. Puedes recogerlo hoy.${s > 0 ? ` Saldo: ${soles(s)}.` : ""}`],
  };
  const wa = texto[p.estado], cotiza = p.estado === "por_cotizar";
  return (
    <Ventana cerrar={cerrar} titulo={<><h2>{p.nombre}</h2><p><b className={`estado ${p.estado}`}>{ESTADO[p.estado]}</b> {p.codigo}</p></>}
      pie={p.estado === "confirmado" ? <button className="boton grande" disabled={ocupado} onClick={() => avanzar("preparando", "Pedido en preparación")}>Empezar a preparar</button>
        : p.estado === "preparando" ? <button className="boton grande" disabled={ocupado} onClick={() => avanzar("listo", "Pedido listo para recoger")}>Marcar como listo</button>
        : p.estado === "listo" && s <= 0 ? <button className="boton grande" disabled={ocupado} onClick={() => avanzar("entregado", "Pedido entregado")}>Entregar</button>
        : cotiza ? <button className="boton grande" disabled={ocupado} onClick={() => correr("cotizar", { precios }, "Precio guardado. Avísale al cliente.")}>Guardar precio</button>
        : p.estado === "cancelado" ? <button className="boton claro grande" disabled={ocupado} onClick={() => avanzar("por_confirmar", "Pedido recuperado")}>Recuperar pedido</button> : undefined}>
      <p className="recojo">Recoge {cuando(p.fecha, D.hoy)} a las {hora12(p.hora)}</p>
      {p.motivo && <p className="nota">{p.motivo}.{p.pagado > 0 && ` Tiene ${soles(p.pagado)} pagados: coordina la devolución.`}</p>}
      <ul className="detalle-items">{p.items.map((i) => (
        <li key={i.id}><div><strong>{linea(i)}</strong>{i.dedicatoria && <p>Dice: “{i.dedicatoria}”</p>}{i.detalle && <p>{i.detalle}</p>}{i.foto && <FotoRef ruta={i.foto} />}</div>
          {cotiza ? <label className="precio">S/<input inputMode="decimal" aria-label={`Precio de ${i.nombre}`} placeholder="0" value={precios[i.id] ?? (i.precio == null ? "" : String(i.precio))} onChange={(e) => setPrecios({ ...precios, [i.id]: e.target.value.replace(",", ".") })} /></label> : <b>{soles(redondo((i.precio ?? 0) * i.cantidad))}</b>}</li>))}</ul>
      {p.nota && <p className="nota">Nota: {p.nota}</p>}
      {["por_cotizar", "por_confirmar"].includes(p.estado) && <p className="carga">{resumen(eseDia) ? `Ese día ya tienes ${resumen(eseDia)}.` : "Ese día no tienes otros pedidos."}</p>}
      {p.total != null && <dl className="cuentas"><div><dt>Total</dt><dd>{soles(p.total)}</dd></div>{p.pagos.map((g, i) => <div key={i}><dt>{MEDIO[g.medio]}{g.operacion && `, op. ${g.operacion}`}, {momento(g.creado_en)}</dt><dd>−{soles(g.monto)}</dd></div>)}<div className="fuerte"><dt>Saldo</dt><dd>{soles(s)}</dd></div></dl>}
      {p.estado === "por_confirmar" && <p className="nota">{p.operacion ? <>El cliente dice que yapeó con la operación <b>{p.operacion}</b>. Búscala en tu Yape antes de confirmar.</> : p.vence_en ? `Se cancela solo si no paga hasta ${momento(p.vence_en)}.` : "Esperando el adelanto."}</p>}
      {p.total != null && s > 0 && !["cancelado", "entregado"].includes(p.estado) && (
        <form className="cobrar" onSubmit={(e) => { e.preventDefault(); correr("cobrar", { monto: valor.replace(",", "."), medio }, p.estado === "por_confirmar" ? "Adelanto registrado. Pedido confirmado." : "Pago registrado"); }}>
          <label className="precio">S/<input inputMode="decimal" aria-label="Monto recibido" value={valor} onChange={(e) => setMonto(e.target.value)} /></label>
          <select aria-label="Cómo pagó" value={medio} onChange={(e) => setMedio(e.target.value)}>{Object.entries(MEDIO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
          <button className="boton" disabled={ocupado}>{p.estado === "por_confirmar" ? "Confirmar adelanto" : "Registrar pago"}</button>
        </form>)}
      <div className="mas">
        {wa && (p.celular || esDemo()) && <a className="boton claro" target="_blank" rel="noreferrer" href={escribir(p, wa[1])}>{wa[0]}</a>}
        {p.celular && <a className="enlace" href={`tel:${p.celular}`}>Llamar al {celular(p.celular)}</a>}
        {p.estado === "por_confirmar" && <button className="enlace" disabled={ocupado} onClick={() => avanzar("confirmado", "Confirmado sin adelanto")}>Confirmar sin adelanto</button>}
        {p.estado === "preparando" && <button className="enlace" disabled={ocupado} onClick={() => avanzar("confirmado", "Regresó a pendientes")}>Regresar a pendientes</button>}
        {p.estado === "listo" && <button className="enlace" disabled={ocupado} onClick={() => avanzar("preparando", "Regresó a preparación")}>Regresar a preparación</button>}
        {p.estado === "entregado" && <button className="enlace" disabled={ocupado} onClick={() => avanzar("listo", "Regresó a listos")}>No se entregó</button>}
        {!["cancelado", "entregado"].includes(p.estado) && !cancelar && <button className="enlace peligro" onClick={() => setCancelar(true)}>Cancelar pedido</button>}
      </div>
      {cancelar && <form className="cancelar" onSubmit={(e) => { e.preventDefault(); correr("cancelar", { motivo }, "Pedido cancelado"); }}><label className="campo">Motivo de la cancelación<input value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} /></label>{p.pagado > 0 && <p>Tiene {soles(p.pagado)} pagados que deberás devolver.</p>}<button className="boton">Cancelar pedido</button><button type="button" className="enlace" onClick={() => setCancelar(false)}>Mantener pedido</button></form>}
    </Ventana>
  );
}

export function Produccion() {
  const { D, abrir } = usePanel(), activos = D.pedidos.filter((p) => ["confirmado", "preparando", "listo"].includes(p.estado) && p.fecha >= D.hoy);
  const fechas = [...new Set([D.hoy, ...activos.map((p) => p.fecha)])].sort(), [f, setF] = useState(fechas.find((x) => x > D.hoy) ?? D.hoy);
  const ps = activos.filter((p) => p.fecha === f), items = ps.flatMap((p) => p.items.map((i) => ({ ...i, p }))), tortas = items.filter((i) => i.tipo === "torta");
  const boc = [...items.filter((i) => i.tipo === "bocadito").reduce((m, i) => m.set(i.nombre, (m.get(i.nombre) ?? 0) + i.unidades * i.cantidad), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const espera = D.pedidos.filter((p) => p.fecha === f && ["por_cotizar", "por_confirmar"].includes(p.estado)).length, nom = cuando(f, D.hoy);
  return (
    <div className="produccion">
      <div className="grupos no-imprimir" role="group" aria-label="Día">{fechas.map((x) => <button key={x} aria-pressed={x === f} onClick={() => setF(x)}>{mayus(cuando(x, D.hoy))}</button>)}</div>
      <h1>{items.length ? `Para ${nom}: ${resumen(contar(items))}` : `Para ${nom} no hay nada confirmado`}</h1>
      {espera > 0 && <p className="nota">{plural(espera, "pedido más espera", "pedidos más esperan")} precio o adelanto. No {espera === 1 ? "está" : "están"} en esta lista.</p>}
      {tortas.length > 0 && <section><h2>Tortas</h2><ul className="lista-prod">{tortas.map((i) => <li key={i.id} data-listo={i.p.estado === "listo"}><span className="ficha-hora">{hora12(i.p.hora)}</span><div><strong>{linea(i)}</strong>{i.dedicatoria && <p>Dice: “{i.dedicatoria}”</p>}{i.detalle && <p>{i.detalle}</p>}<button className="enlace" onClick={() => abrir(i.p.id)}>{i.p.nombre}, {i.p.codigo}{i.p.estado === "listo" ? ", ya está listo" : ""}</button></div></li>)}</ul></section>}
      {boc.length > 0 && <section><h2>Bocaditos</h2><ul className="lista-prod cuenta">{boc.map(([k, n]) => <li key={k}><b>{n}</b><span>{k}</span></li>)}</ul></section>}
      {items.length > 0 && <button className="boton claro no-imprimir" onClick={() => print()}>Imprimir lista</button>}
    </div>
  );
}
