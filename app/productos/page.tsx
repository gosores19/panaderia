import type { Metadata } from "next";
import Carta from "../componentes/Carta";
import { PortadaInterior } from "../componentes/Interior";
import { NEGOCIO } from "@/lib/negocio";
import { cargarWeb } from "@/lib/servidor";

export const revalidate = 60;
export const metadata: Metadata = { title: `Productos, ${NEGOCIO.completo}` };

export default async function Productos() {
  const web = await cargarWeb();
  return (
    <>
      <PortadaInterior titulo="Nuestros productos" bajada="Tortas, bocaditos y pan del día. Elige lo que quieras y arma tu pedido." foto="/fotos/paginas/mesa-bocaditos.jpg" enfoque="center 40%" muestra={web?.negocio.muestra ?? true} />
      <Carta inicial={web} />
    </>
  );
}
