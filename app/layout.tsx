import type { Metadata, Viewport } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/playwrite-pe";
import "@fontsource-variable/grenze-gotisch";
import "./globals.css";
import { NEGOCIO } from "@/lib/negocio";
import { Carrito } from "@/lib/carrito";
import { Movimiento } from "./componentes/Mueve";

export const metadata: Metadata = {
  title: `${NEGOCIO.completo}, ${NEGOCIO.ciudad}`,
  description: "Tortas y bocaditos por encargo en Huancayo. Elige, deja tu adelanto y recoge en la tienda.",
  robots: { index: false }, // Quitar cuando la panadería apruebe la web y sus precios
};
export const viewport: Viewport = { themeColor: "#b3131c", width: "device-width", initialScale: 1 };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return <html lang="es-PE"><body><Movimiento><Carrito>{children}</Carrito></Movimiento></body></html>;
}
