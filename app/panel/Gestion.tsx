"use client";
import { useState } from "react";
import { MEDIO, ORIGEN, usePanel, Ventana } from "./nucleo";
import type { Categoria, Pedido, Producto } from "@/lib/tipos";
import { fecha, hora12, redondo, soles, sumar } from "@/lib/util";

type Linea = { variante: number; cantidad: number; sabor: string; dedicatoria: string; detalle: string; precio: string; texto: string; unit: number };

export function Nuevo({ cerrar, creado }: { cerrar: () => void; creado: (id: string) => void }) {
  const { D, hacer, avisar } = usePanel(), cats = D.catalogo.filter((c) => c.tipo !== "vitrina"), prods = cats.flatMap((c) => c.productos.filter((p) => p.activo).map((p) => ({ ...p, tipo: c.tipo })));
  const [lineas, setLineas] = useState<Linea[]>([]), [pid, setPid] = useState(prods[0]?.id ?? 0), p = prods.find((x) => x.id === pid) ?? prods[0];
  const [vid, setVid] = useState(p?.variantes[0]?.id ?? 0), [x, setX] = useState({ cantidad: 1, sabor: "", dedicatoria: "", detalle: "", precio: "" });
  const [c, setC] = useState({ nombre: "", celular: "", fecha: sumar(D.hoy, 2), hora: 12, origen: "tienda", nota: "", pago: "", medio: "efectivo", confirmar: false, forzar: false }), [ocupado, setOcupado] = useState(false);
  const v = p?.variantes.find((y) => y.id === vid) ?? p?.variantes[0], total = redondo(lineas.reduce((s, l) => s + l.unit * l.cantidad, 0)), sinPrecio = lineas.some((l) => !l.unit);
  const agregar = () => {
    if (!p || !v) return; if (p.sabores.length && !x.sabor) return avisar("Elige el sabor.", true);
    const unit = p.a_cotizar ? Number(x.precio.replace(",", ".")) || 0 : v.precio ?? 0;
    setLineas([...lineas, { ...x, precio: p.a_cotizar && unit ? String(unit) : "", variante: v.id, unit, texto: `${x.cantidad} × ${p.nombre}, ${v.nombre.toLowerCase()}${x.sabor ? `, ${x.sabor.toLowerCase()}` : ""}` }]);
    setX({ cantidad: 1, sabor: "", dedicatoria: "", detalle: "", precio: "" });
  };
  const guardar = async () => {
    setOcupado(true);
    const r = await hacer<Pedido>("crear", { ...c, pago: c.pago.replace(",", "."), items: lineas.map(({ texto, unit, ...l }) => l) }, "Pedido guardado"); // eslint-disable-line @typescript-eslint/no-unused-vars
    setOcupado(false); if (r) creado(r.id);
  };
  return (
    <Ventana cerrar={cerrar} titulo={<h2>Nuevo pedido</h2>} pie={<button className="boton grande" disabled={ocupado || !lineas.length} onClick={guardar}>Guardar pedido{lineas.length > 0 && <b>{sinPrecio ? "Por cotizar" : soles(total)}</b>}</button>}>
      {lineas.length > 0 && <ul className="detalle-items">{lineas.map((l, i) => <li key={i}><div><strong>{l.texto}</strong>{l.dedicatoria && <p>Dice: “{l.dedicatoria}”</p>}</div><b>{l.unit ? soles(redondo(l.unit * l.cantidad)) : "Por cotizar"}</b><button className="enlace" onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>Quitar</button></li>)}</ul>}
      {p && v && <div className="agregar">
        <label className="campo">Producto<select value={p.id} onChange={(e) => { const q = prods.find((y) => y.id === Number(e.target.value))!; setPid(q.id); setVid(q.variantes[0].id); setX({ ...x, sabor: "" }); }}>{cats.map((k) => <optgroup key={k.id} label={k.nombre}>{k.productos.filter((y) => y.activo).map((y) => <option key={y.id} value={y.id}>{y.nombre}</option>)}</optgroup>)}</select></label>
        <div className="dos"><label className="campo">Tamaño<select value={v.id} onChange={(e) => setVid(Number(e.target.value))}>{p.variantes.map((y) => <option key={y.id} value={y.id}>{y.nombre}{!p.a_cotizar ? `, ${soles(y.precio)}` : ""}</option>)}</select></label>
          <label className="campo">Cantidad<input type="number" min={1} max={50} value={x.cantidad} onChange={(e) => setX({ ...x, cantidad: Math.min(50, Math.max(1, Number(e.target.value))) })} /></label></div>
        {p.sabores.length > 0 && <label className="campo">Sabor<select value={x.sabor} onChange={(e) => setX({ ...x, sabor: e.target.value })}><option value="">Elige uno</option>{p.sabores.map((s) => <option key={s}>{s}</option>)}</select></label>}
        {p.tipo === "torta" && <label className="campo">Dedicatoria <i>opcional</i><input maxLength={80} value={x.dedicatoria} onChange={(e) => setX({ ...x, dedicatoria: e.target.value })} /></label>}
        {p.a_cotizar && <><label className="campo">Cómo la quiere<input maxLength={400} value={x.detalle} onChange={(e) => setX({ ...x, detalle: e.target.value })} /></label><label className="campo">Precio acordado en soles <i>vacío si falta cotizar</i><input inputMode="decimal" value={x.precio} onChange={(e) => setX({ ...x, precio: e.target.value })} /></label></>}
        <button className="boton claro" onClick={agregar}>Agregar producto</button>
      </div>}
      <div className="dos"><label className="campo">Nombre<input value={c.nombre} maxLength={80} onChange={(e) => setC({ ...c, nombre: e.target.value })} /></label><label className="campo">Celular <i>opcional</i><input inputMode="tel" value={c.celular} onChange={(e) => setC({ ...c, celular: e.target.value })} /></label></div>
      <div className="dos"><label className="campo">Día de recojo<input type="date" min={D.hoy} value={c.fecha} onChange={(e) => setC({ ...c, fecha: e.target.value })} /></label><label className="campo">Hora<select value={c.hora} onChange={(e) => setC({ ...c, hora: Number(e.target.value) })}>{Array.from({ length: D.negocio.cierra - D.negocio.abre }, (_, i) => D.negocio.abre + i).map((h) => <option key={h} value={h}>{hora12(h)}</option>)}</select></label></div>
      <label className="campo">Llegó por<select value={c.origen} onChange={(e) => setC({ ...c, origen: e.target.value })}>{Object.entries(ORIGEN).filter(([k]) => k !== "web").map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      {!sinPrecio && <div className="dos"><label className="campo">Adelanto recibido en soles<input inputMode="decimal" value={c.pago} onChange={(e) => setC({ ...c, pago: e.target.value })} /></label><label className="campo">Medio<select value={c.medio} onChange={(e) => setC({ ...c, medio: e.target.value })}>{Object.entries(MEDIO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label></div>}
      <label className="campo">Nota <i>opcional</i><input value={c.nota} maxLength={300} onChange={(e) => setC({ ...c, nota: e.target.value })} /></label>
      {!sinPrecio && <label className="casilla"><input type="checkbox" checked={c.confirmar} onChange={(e) => setC({ ...c, confirmar: e.target.checked })} />Confirmar aunque no deje adelanto</label>}
      <label className="casilla"><input type="checkbox" checked={c.forzar} onChange={(e) => setC({ ...c, forzar: e.target.checked })} />Aceptar aunque pase el tope del día o la anticipación</label>
    </Ventana>
  );
}

function FilaProducto({ p, c }: { p: Producto; c: Categoria }) {
  const { D, hacer } = usePanel(), [e, setE] = useState<Record<string, string>>({}), dueno = D.rol === "dueno";
  return (
    <li data-oculto={!p.activo}><div><strong>{p.nombre}</strong><small>{p.activo ? (c.tipo === "vitrina" ? "Se muestra sin precio" : p.a_cotizar ? "Precio por cotizar" : "") : "Oculto en la web"}</small></div>
      {!p.a_cotizar && p.variantes.length > 0 && <form onSubmit={async (x) => { x.preventDefault(); if (await hacer("producto", { id: p.id, precios: e }, "Precios guardados")) setE({}); }}>
        {p.variantes.map((v) => <label key={v.id}>{v.nombre}<span className="precio">S/<input disabled={!dueno} inputMode="decimal" value={e[v.id] ?? String(v.precio ?? "")} onChange={(x) => setE({ ...e, [v.id]: x.target.value.replace(",", ".") })} /></span></label>)}
        {Object.keys(e).length > 0 && <button className="boton">Guardar precios</button>}</form>}
      {dueno && <button className="enlace" onClick={() => hacer("producto", { id: p.id, activo: !p.activo }, p.activo ? `${p.nombre} ya no se ve en la web` : `${p.nombre} se ve en la web`)}>{p.activo ? "Ocultar" : "Mostrar"}</button>}</li>
  );
}
export function Catalogo() {
  const { D } = usePanel();
  return <div className="gestion"><h1>Catálogo</h1>{D.negocio.muestra && <p className="nota">Los precios son de ejemplo. Cámbialos por los reales antes de abrir la web al público.</p>}{D.catalogo.map((c) => <section key={c.id}><h2>{c.nombre}</h2><ul className="lista-cat">{c.productos.map((p) => <FilaProducto key={p.id} p={p} c={c} />)}</ul></section>)}</div>;
}

export function Ajustes() {
  const { D, hacer } = usePanel(), [n, setN] = useState(D.negocio), [d, setD] = useState({ fecha: "", cerrado: true, tope_tortas: "", tope_bocaditos: "", motivo: "" });
  const t = (k: keyof typeof n, nombre: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => <label className="campo">{nombre}<input value={String(n[k] ?? "")} onChange={(e) => setN({ ...n, [k]: e.target.value })} {...extra} /></label>;
  const num = (k: keyof typeof n, nombre: string, max: number, min = 0) => t(k, nombre, { type: "number", min, max, required: true });
  return (
    <div className="gestion"><h1>Ajustes</h1>
      <form onSubmit={(e) => { e.preventDefault(); hacer("ajustes", n, "Ajustes guardados"); }}>
        <section><h2>Datos de la tienda</h2>{t("direccion", "Dirección", { maxLength: 160 })}<div className="dos">{t("whatsapp", "WhatsApp que recibe pedidos", { inputMode: "tel" })}{t("yape_numero", "Número de Yape", { inputMode: "tel" })}</div>{t("yape_titular", "Nombre que aparece en Yape", { maxLength: 80 })}<div className="dos">{num("abre", "Abre a las (0 a 23)", 23)}{num("cierra", "Cierra a las (1 a 24)", 24, 1)}</div></section>
        <section><h2>Reglas de los pedidos</h2><div className="dos">{num("adelanto_pct", "Adelanto en %", 100)}{num("horas_para_pagar", "Horas para pagar el adelanto", 240, 1)}{num("horas_tortas", "Anticipación de tortas en horas", 720)}{num("horas_bocaditos", "Anticipación de bocaditos en horas", 720)}{num("tope_tortas", "Tortas por día", 9999)}{num("tope_bocaditos", "Bocaditos por día", 99999)}</div></section>
        <button className="boton grande">Guardar ajustes</button>
      </form>
      <section><h2>Feriados y días con otro tope</h2>
        {D.dias.length > 0 && <ul className="lista-dias">{D.dias.map((x) => <li key={x.fecha}><span><strong>{fecha(x.fecha)}</strong>{x.cerrado ? ` Cerrado${x.motivo ? `: ${x.motivo}` : ""}` : ` Tope: ${x.tope_tortas ?? n.tope_tortas} tortas y ${x.tope_bocaditos ?? n.tope_bocaditos} bocaditos`}</span><button className="enlace" onClick={() => hacer("dia", { fecha: x.fecha, quitar: true }, "Día normal otra vez")}>Quitar</button></li>)}</ul>}
        <form onSubmit={async (e) => { e.preventDefault(); if (await hacer("dia", d, "Día guardado")) setD({ ...d, fecha: "", motivo: "" }); }}>
          <div className="dos"><label className="campo">Día<input type="date" required min={D.hoy} value={d.fecha} onChange={(e) => setD({ ...d, fecha: e.target.value })} /></label><label className="campo">Qué pasa ese día<select value={d.cerrado ? "1" : "0"} onChange={(e) => setD({ ...d, cerrado: e.target.value === "1" })}><option value="1">No se atiende</option><option value="0">Tiene otro tope</option></select></label></div>
          {d.cerrado ? <label className="campo">Motivo que verá el cliente <i>opcional</i><input maxLength={100} value={d.motivo} onChange={(e) => setD({ ...d, motivo: e.target.value })} /></label> : <div className="dos"><label className="campo">Tortas ese día<input type="number" min={0} value={d.tope_tortas} onChange={(e) => setD({ ...d, tope_tortas: e.target.value })} /></label><label className="campo">Bocaditos ese día<input type="number" min={0} value={d.tope_bocaditos} onChange={(e) => setD({ ...d, tope_bocaditos: e.target.value })} /></label></div>}
          <button className="boton claro">Guardar día</button>
        </form></section>
    </div>
  );
}
