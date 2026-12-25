import type { Item } from "./tipos";
// Fechas siempre como texto AAAA-MM-DD, y "hoy" siempre en hora de Lima
export const hoyLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
const aDia = (f: string) => new Date(`${f}T12:00:00Z`);
export const sumar = (f: string, n: number) => { const d = aDia(f); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const diaSemana = (f: string) => (aDia(f).getUTCDay() + 6) % 7; // 0 = lunes
export const fecha = (f: string, o: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => aDia(f).toLocaleDateString("es-PE", { ...o, timeZone: "UTC" }).replace(",", "");
export const cuando = (f: string, hoy = hoyLima()) => (f === hoy ? "hoy" : f === sumar(hoy, 1) ? "mañana" : fecha(f, { weekday: "short", day: "numeric", month: "short" }));
export const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const hora12 = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? "a. m." : "p. m."}`;
export const momento = (t: string) => {
  const d = new Date(t), dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(d);
  return `${cuando(dia)}, ${d.toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "America/Lima" })}`;
};
export const soles = (n: number | string | null) => (n == null ? "Por cotizar" : `S/ ${Number(n).toLocaleString("en-US", Number(n) % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})}`);
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export const celular = (c: string) => c.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
export const redondo = (n: number) => Math.round(n * 100) / 100;
export const contar = (items: Pick<Item, "tipo" | "unidades" | "cantidad">[]) => ({
  tortas: items.filter((i) => i.tipo === "torta").reduce((s, i) => s + i.unidades * i.cantidad, 0),
  bocaditos: items.filter((i) => i.tipo === "bocadito").reduce((s, i) => s + i.unidades * i.cantidad, 0),
});
export const resumen = (c: { tortas: number; bocaditos: number }) => [c.tortas && plural(c.tortas, "torta", "tortas"), c.bocaditos && plural(c.bocaditos, "bocadito", "bocaditos")].filter(Boolean).join(" y ");
export const linea = (i: Item) => `${i.cantidad} × ${i.nombre}, ${i.variante.toLowerCase()}${i.sabor ? `, ${i.sabor.toLowerCase()}` : ""}`;
// Sin emojis: en enlaces de WhatsApp llegan rotos a la computadora
export const enlaceWhatsApp = (numero: string | null | undefined, texto: string) => `https://wa.me/${numero ? `51${numero}` : ""}?text=${encodeURIComponent(texto)}`;

// Reduce la foto antes de guardarla (máximo 1200 px, JPG): pesa poco y sube rápido
export async function comprimir(archivo: File): Promise<string> {
  const img = await createImageBitmap(archivo).catch(() => null);
  if (!img) throw new Error("No pudimos abrir esa imagen. Prueba con una foto JPG o PNG.");
  for (const [lado, calidad] of [[1200, 0.78], [900, 0.65]] as const) {
    const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const u = c.toDataURL("image/jpeg", calidad);
    if (u.length < 900_000) return u;
  }
  throw new Error("La foto es demasiado pesada. Prueba con otra.");
}
