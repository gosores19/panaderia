import Catalogo from "./componentes/Catalogo";
import { Pie } from "./componentes/Marco";
import PortadaTorta from "./componentes/PortadaTorta";
import { cargarWeb } from "@/lib/servidor";

export const revalidate = 60;
export default async function Inicio() {
  const web = await cargarWeb();
  return (
    <>
      <PortadaTorta muestra={web?.negocio.muestra ?? true} />
      <main>
        <Catalogo inicial={web} />
      </main>
      <Pie negocio={web?.negocio ?? null} />
    </>
  );
}
