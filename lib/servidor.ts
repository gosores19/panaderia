import { NEGOCIO } from "./negocio";
import type { Web } from "./tipos";
// Catálogo leído en el servidor, para que la página cargue ya con los productos
export async function cargarWeb(): Promise<Web | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, llave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !llave) return null;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/panaderia_web`, { method: "POST", headers: { apikey: llave, "Content-Type": "application/json" }, body: JSON.stringify({ p: { negocio: NEGOCIO.slug } }), next: { revalidate: 60 }, signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
