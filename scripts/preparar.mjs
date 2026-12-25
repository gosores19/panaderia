// 1) Anota qué fotos hay en public/fotos  2) Copia a /public el PostgreSQL y el SQL de la demostración
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
const fotos = Object.fromEntries(readdirSync("public/fotos").filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).map((f) => [f.replace(/\.\w+$/, ""), `/fotos/${f}`]));
writeFileSync("lib/fotos.json", JSON.stringify(fotos, null, 2) + "\n");
const de = "node_modules/@electric-sql/pglite/dist", a = "public/pglite";
rmSync(a, { recursive: true, force: true });
for (const d of ["", "worker", "fs"]) mkdirSync(`${a}/${d}`, { recursive: true });
for (const f of readdirSync(de)) if (/\.(js|wasm|data)$/.test(f)) cpSync(`${de}/${f}`, `${a}/${f}`);
cpSync(`${de}/worker/index.js`, `${a}/worker/index.js`);
for (const f of readdirSync(`${de}/fs`)) if (f.endsWith(".js")) cpSync(`${de}/fs/${f}`, `${a}/fs/${f}`);
mkdirSync("public/sql", { recursive: true });
for (const f of ["01_esquema", "02_funciones", "04_catalogo", "demo"]) cpSync(`supabase/${f}.sql`, `public/sql/${f}.sql`);
console.log(`Listo: ${Object.keys(fotos).length} fotos de productos y demostración preparada`);
