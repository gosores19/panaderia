import type { Metadata } from "next";
import Contacto from "../componentes/Contacto";
import { PortadaInterior } from "../componentes/Interior";
import { NEGOCIO } from "@/lib/negocio";
import { cargarWeb } from "@/lib/servidor";

export const revalidate = 60;
export const metadata: Metadata = { title: `Contacto, ${NEGOCIO.completo}` };

export default async function ContactoPagina() {
  const web = await cargarWeb();
  return (
    <>
      <PortadaInterior titulo="Contáctanos" bajada="Escríbenos para pedidos especiales, eventos o cualquier consulta." foto="/fotos/paginas/galletas.jpg" enfoque="center" muestra={web?.negocio.muestra ?? true} />
      <Contacto inicial={web} />
    </>
  );
}
