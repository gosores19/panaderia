// PostgreSQL dentro del navegador, compartido entre las pestañas abiertas.
// Ejecuta el mismo SQL que usa Supabase, con pedidos inventados.
import { worker } from "/pglite/worker/index.js";
import { PGlite } from "/pglite/index.js";

const VERSION = 1; // súbela cuando cambie el SQL: la demo se arma de nuevo

worker({
  async init() {
    let db;
    try { db = await PGlite.create({ dataDir: `idb://panaderia-demo-v${VERSION}`, relaxedDurability: true }); }
    catch { db = await PGlite.create(); } // navegación privada: solo en memoria
    // Los pedidos de ejemplo giran alrededor de hoy: cada día la demo se arma de nuevo
    let lista = false;
    try { lista = (await db.query("select exists (select 1 from panaderia.pedidos) and (select (creado_en at time zone 'America/Lima')::date = panaderia.hoy() from panaderia.negocios limit 1) as si")).rows[0].si; } catch {}
    if (!lista) {
      await db.exec("drop schema if exists panaderia cascade; create schema if not exists auth; create table if not exists auth.users (id uuid primary key); create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;");
      for (const f of ["01_esquema", "02_funciones", "04_catalogo", "demo"]) {
        const r = await fetch(`/sql/${f}.sql`);
        if (!r.ok) throw new Error("No se pudo preparar la demostración.");
        await db.exec(await r.text());
      }
      await db.exec("select panaderia.sembrar()");
    }
    return db;
  },
});
