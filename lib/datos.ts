// Única puerta a la base de datos. Hay dos modos y la app no nota la diferencia:
//  · real: Supabase (si están las llaves en las variables de entorno)
//  · demo: PostgreSQL dentro del navegador, con el mismo SQL (sin llaves, o entrando por /demo)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NEGOCIO } from "./negocio";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", llave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const HAY_SUPABASE = Boolean(url && llave);
export const esDemo = () => {
  if (!HAY_SUPABASE) return true;
  try { return sessionStorage.getItem("panaderia-demo") === "1"; } catch { return false; }
};
export const usarDemo = (si: boolean) => { try { if (si) sessionStorage.setItem("panaderia-demo", "1"); else sessionStorage.removeItem("panaderia-demo"); } catch {} };
let _sb: SupabaseClient | null = null;
export const sb = () => (_sb ??= createClient(url, llave));

type Bd = { query: (q: string, p?: unknown[]) => Promise<{ rows: any[] }> };
let _demo: Promise<Bd> | null = null;
function demo() {
  return (_demo ??= (async () => {
    const ruta = "/pglite/worker/index.js";
    const { PGliteWorker } = await import(/* webpackIgnore: true */ ruta);
    return (await PGliteWorker.create(new Worker("/demo-worker.js", { type: "module" }))) as Bd;
  })().catch((e) => { _demo = null; throw e; }));
}

// Aviso entre pestañas: si pides en la web, el panel abierto al lado se entera al instante
const LECTURAS = new Set(["web", "dias", "consultar", "datos", "pulso"]);
const canal = () => (typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("panaderia"));
export function alCambiar(fn: () => void) {
  const c = canal();
  if (c) c.onmessage = fn;
  return () => c?.close();
}

export async function llamar<T = any>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const p = { ...args, negocio: NEGOCIO.slug };
  let r: any;
  if (esDemo()) {
    try { r = (await (await demo()).query(`select public.panaderia_${fn}($1::jsonb) as j`, [JSON.stringify(p)])).rows[0].j; }
    catch (e: any) { throw new Error(mensaje(e?.message)); }
  } else {
    const { data, error } = await sb().rpc(`panaderia_${fn}`, { p });
    if (error) throw new Error(mensaje(error.message));
    r = data;
  }
  if (!LECTURAS.has(fn)) { const c = canal(); c?.postMessage(1); c?.close(); }
  return r as T;
}

const BALDE = "panaderia-referencias";
export async function subirFoto(pedido: string, item: number, dataUrl: string) {
  let ruta = dataUrl;
  if (!esDemo()) {
    ruta = `${pedido}/${item}.jpg`;
    const { error } = await sb().storage.from(BALDE).upload(ruta, await (await fetch(dataUrl)).blob(), { contentType: "image/jpeg" });
    if (error) throw new Error(error.message);
  }
  await llamar("foto", { pedido, item, ruta });
}
export async function verFoto(ruta: string) {
  if (ruta.startsWith("data:")) return ruta;
  const { data } = await sb().storage.from(BALDE).createSignedUrl(ruta, 3600);
  return data?.signedUrl ?? null;
}

function mensaje(m = "") {
  if (/violates|syntax|invalid input|permission denied|out of range|cannot cast/i.test(m)) return "No se pudo guardar. Revisa los datos e inténtalo de nuevo.";
  if (/fetch|network/i.test(m)) return "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
  return m || "Algo falló. Inténtalo de nuevo.";
}
