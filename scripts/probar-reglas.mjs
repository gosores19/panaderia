// Prueba las reglas del negocio en un PostgreSQL temporal. Uso: npm run probar
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const sql = (f) => fs.readFileSync(`supabase/${f}.sql`, "utf8");
const db = await PGlite.create();
await db.exec(`create schema auth; create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create role anon; create role authenticated; create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); create table storage.objects (bucket_id text, name text); grant usage on schema storage, auth to anon, authenticated; alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;`);
for (const f of ["01_esquema", "02_funciones", "03_permisos", "04_catalogo", "demo"]) await db.exec(sql(f));

let fallas = 0;
const ok = (c, m) => { console.log(c ? "✓" : "✗ FALLA", m); if (!c) fallas++; };
const f = async (n, p = {}) => (await db.query(`select public.panaderia_${n}($1::jsonb) j`, [JSON.stringify({ negocio: "adrianito", ...p })])).rows[0].j;
const mal = async (n, p, m) => { try { await f(n, p); ok(false, `${n} debió fallar: ${m}`); } catch (e) { ok(e.message.includes(m), `${n} rechaza: ${e.message}`); } };
const hoy = (await db.query("select panaderia.hoy()::text h")).rows[0].h;
const mas = (n) => { const d = new Date(`${hoy}T12:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

const web = await f("web"), prod = Object.fromEntries(web.catalogo.flatMap((c) => c.productos.map((p) => [p.clave, p])));
ok(web.catalogo.length === 4 && prod["pan-yema"].variantes.length === 0, "la web ve 4 categorías y el pan sin encargo");
ok(web.negocio.demo === undefined && web.negocio.muestra === true, "la web sabe que es una muestra");
const v = (c, i = 0) => prod[c].variantes[i].id;
const cliente = { nombre: "Ana Prueba", celular: "+51 987 654 321", hora: 12 };

// Calendario y anticipación
let dias = await f("dias", { tortas: 1 });
ok(dias[0].motivo?.includes("48 horas") && dias[1].motivo?.includes("48 horas") && !dias[3].motivo, "tortas: 48 horas de anticipación");
ok((await f("dias", { bocaditos: 100 })).slice(0, 3).filter((d) => !d.motivo).length >= 1, "bocaditos: 24 horas de anticipación");
await mal("pedir", { ...cliente, fecha: mas(1), items: [{ variante: v("torta-chocolate") }] }, "48 horas");

// Pedido de catálogo: el precio lo pone la base aunque el navegador mande otro
const items = [{ variante: v("torta-chocolate", 1), cantidad: 1, dedicatoria: "  Feliz   día ", precio: 1 }, { variante: v("alfajores", 1), cantidad: 1 }];
const a = await f("pedir", { ...cliente, fecha: mas(10), items });
ok(a.total === 130 && a.adelanto === 65 && a.estado === "por_confirmar", "total 130, adelanto 65");
ok(a.items[0].dedicatoria === "Feliz día" && a.items[0].precio === 75, "limpia la dedicatoria e ignora el precio del navegador");
ok((await f("pedir", { ...cliente, celular: "911222333", fecha: mas(11), items: [{ variante: v("alfajores", 1) }] })).adelanto === 28, "55 → adelanto redondeado a 28");
await mal("pedir", { ...cliente, celular: "12345", fecha: mas(10), items }, "9 dígitos");
await mal("pedir", { ...cliente, fecha: mas(10), hora: 22, items }, "cerrada");
await mal("pedir", { ...cliente, fecha: mas(10), items: [] }, "vacío");
await mal("pedir", { ...cliente, fecha: mas(10), items: [{ variante: v("tres-leches") }] }, "sabor");

// Tope diario
await mal("pedir", { ...cliente, fecha: mas(10), items: [{ variante: v("torta-chocolate"), cantidad: 6 }] }, "hasta 5 tortas");
await mal("pedir", { ...cliente, fecha: mas(10), items: [{ variante: v("torta-chocolate"), cantidad: 5 }] }, "Ya no quedan cupos de tortas");
ok((await f("dias", { tortas: 5 }))[10].motivo?.includes("cupos") && !(await f("dias", { tortas: 4 }))[10].motivo, "el calendario respeta los cupos");
ok((await f("dias", { bocaditos: 401 }))[10].motivo?.includes("cupos"), "cupos de bocaditos");

// Consulta y aviso de Yape
await mal("consultar", { codigo: a.codigo, celular: "1111" }, "No encontramos");
ok((await f("consultar", { codigo: a.codigo.toLowerCase(), celular: "4321" })).id === undefined, "consulta con código y 4 dígitos, sin exponer el id");
await mal("informar_adelanto", { codigo: a.codigo, celular: "4321", operacion: "1" }, "número de operación");
const inf = await f("informar_adelanto", { codigo: a.codigo, celular: "4321", operacion: "00123456" });
ok(inf.estado === "por_confirmar" && inf.vence_en === null && inf.pagado === 0, "avisar el Yape no confirma el pedido");

// Panel: cobrar, avanzar, entregar
await mal("cobrar", { pedido: a.id, monto: 500 }, "mayor que el saldo");
let x = await f("cobrar", { pedido: a.id, monto: 65 });
ok(x.estado === "confirmado" && x.pagos[0].operacion === "00123456", "una persona valida el Yape y queda confirmado");
await mal("avanzar", { pedido: a.id, estado: "listo" }, "cambió");
await f("avanzar", { pedido: a.id, estado: "preparando" }); await f("avanzar", { pedido: a.id, estado: "listo" });
await mal("avanzar", { pedido: a.id, estado: "entregado" }, "Falta cobrar S/ 65");
await f("cobrar", { pedido: a.id, monto: 65, medio: "efectivo" });
ok((await f("avanzar", { pedido: a.id, estado: "entregado" })).estado === "entregado", "se entrega sin deuda");
await mal("cancelar", { pedido: a.id }, "ya no se puede");

// Por cotizar
const c = await f("pedir", { ...cliente, fecha: mas(12), items: [{ variante: v("torta-personalizada"), sabor: "Vainilla", detalle: "Con mariposas" }, { variante: v("trufas") }] });
ok(c.estado === "por_cotizar" && c.total === null && c.vence_en === null, "la torta personalizada entra por cotizar, sin plazo");
await mal("cobrar", { pedido: c.id, monto: 10 }, "Primero pon el precio");
let D = await f("datos"); const cp = D.pedidos.find((p) => p.id === c.id);
await mal("cotizar", { pedido: c.id, precios: {} }, "Pon el precio");
x = await f("cotizar", { pedido: c.id, precios: { [cp.items[0].id]: 150 } });
ok(x.estado === "por_confirmar" && x.total === 182 && x.adelanto === 91 && x.vence_en, "al cotizar suma todo y empieza el plazo");

// Vencimiento y recuperación
await db.query("update panaderia.pedidos set vence_en = now() - interval '1 minute' where id = $1", [c.id]);
ok((await f("consultar", { codigo: c.codigo, celular: "4321" })).estado === "cancelado", "sin adelanto se cancela al vencer");
ok((await f("avanzar", { pedido: c.id, estado: "por_confirmar" })).vence_en !== null, "el panel puede recuperarlo");

// Foto de referencia
await mal("foto", { pedido: c.id, item: cp.items[0].id, ruta: "otra/ruta.jpg" }, "No se pudo");
const ruta = `${c.id}/${cp.items[0].id}.jpg`;
await db.exec("set role anon");
await db.query("insert into storage.objects values ('panaderia-referencias', $1)", [ruta]); ok(true, "el cliente sube la foto de su ítem");
let e1 = ""; try { await db.query("insert into storage.objects values ('panaderia-referencias', 'cualquiera/1.jpg')"); } catch (e) { e1 = e.message; } ok(e1.includes("row-level security"), "nadie sube archivos sueltos");
await f("foto", { pedido: c.id, item: cp.items[0].id, ruta }); await db.exec("reset role");
ok((await f("datos")).pedidos.find((p) => p.id === c.id).items[0].foto === ruta, "la foto queda en el pedido");
ok(!(await db.query("select public.panaderia_puede_subir($1) s", [ruta])).rows[0].s, "no se puede reemplazar la foto");

// Pedido a mano, días especiales, catálogo y ajustes
await mal("crear", { nombre: "Por teléfono", fecha: hoy, hora: 19, items: [{ variante: v("torta-chocolate") }] }, "48 horas");
x = await f("crear", { nombre: "Por teléfono", fecha: hoy, hora: 19, forzar: true, pago: 20, medio: "yape", items: [{ variante: v("torta-personalizada"), sabor: "Chocolate", precio: 90 }] });
ok(x.estado === "confirmado" && x.total === 90 && x.pagado === 20 && x.celular === null, "el panel puede forzar la fecha y poner precio");
await f("dia", { fecha: mas(20), cerrado: true, motivo: "Feriado" }); ok((await f("dias", { tortas: 1 }))[20].motivo === "Feriado", "día cerrado");
await f("dia", { fecha: mas(20), quitar: true }); ok(!(await f("dias", { tortas: 1 }))[20].motivo, "día reabierto");
await f("producto", { id: prod["trufas"].id, activo: false }); await mal("pedir", { ...cliente, fecha: mas(12), items: [{ variante: v("trufas") }] }, "ya no está disponible");
await mal("producto", { id: prod["alfajores"].id, precios: { [v("alfajores")]: "0" } }, "mayores que cero");
await f("producto", { id: prod["alfajores"].id, precios: { [v("alfajores")]: "33.5" } }); ok((await f("web")).catalogo[1].productos[0].variantes[0].precio === 33.5, "cambia un precio");
const aj = { ...D.negocio, whatsapp: "51 911 111 111", yape_numero: "" }; await f("ajustes", aj); ok((await f("web")).negocio.whatsapp === "911111111", "guarda los ajustes");
await mal("ajustes", { ...aj, cierra: 5 }, "después de la de apertura");

// Abuso
for (let i = 0; i < 4; i++) await f("pedir", { ...cliente, celular: "955555555", fecha: mas(14 + i), items: [{ variante: v("alfajores") }] });
await mal("pedir", { ...cliente, celular: "955555555", fecha: mas(20), items: [{ variante: v("alfajores") }] }, "varios pedidos");

// Permisos como en Supabase
await f("producto", { id: prod["trufas"].id, activo: true });
await db.exec("select panaderia.sembrar(); update panaderia.negocios set demo = false");
await mal("datos", {}, "no tiene acceso");
await db.exec("set role anon"); ok((await f("web")).catalogo.length === 4, "un visitante ve la web");
await mal("datos", {}, "permission denied"); await mal("cobrar", {}, "permission denied");
let e2 = ""; try { await db.query("select * from panaderia.pedidos"); } catch (e) { e2 = e.message; } ok(e2.includes("permission denied"), "un visitante no lee las tablas");
await db.exec("reset role");
const u = "11111111-1111-1111-1111-111111111111", otro = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users values ('${u}'), ('${otro}'); insert into panaderia.personal select id, '${u}', 'Caja', 'personal' from panaderia.negocios; set role authenticated; set test.uid = '${u}'`);
D = await f("datos"); ok(D.rol === "personal" && D.pedidos.length === 9, "el personal entra y ve 9 pedidos de ejemplo");
await mal("ajustes", D.negocio, "Solo el dueño");
await db.exec(`set test.uid = '${otro}'`); await mal("datos", {}, "no tiene acceso"); await mal("avanzar", { pedido: D.pedidos[0].id, estado: "listo" }, "no tiene acceso");
console.log(fallas ? `\n${fallas} fallas` : "\nTodo en orden"); process.exit(fallas ? 1 : 0);
