import Caja from "./componentes/Caja";
import Catalogo from "./componentes/Catalogo";
import { Cabecera, Pie } from "./componentes/Marco";
import Torta from "./componentes/Torta";
import { cargarWeb } from "@/lib/servidor";

export const revalidate = 60;
export default async function Inicio() {
  const web = await cargarWeb();
  return (
    <>
      <Cabecera muestra={web?.negocio.muestra ?? true} />
      <main>
        <section className="portada"><div className="ancho">
          <div className="portada-texto">
            <h1>Tortas y bocaditos por encargo en Huancayo</h1>
            <p>Elige en la web, deja tu adelanto por Yape y recoge en la tienda el día que lo necesitas.</p>
            <div className="acciones"><a className="boton grande" href="#tortas">Ver tortas</a><a className="boton claro grande" href="#bocaditos">Ver bocaditos</a></div>
          </div>
          <Caja><Torta /></Caja>
        </div></section>
        <Catalogo inicial={web} />
      </main>
      <Pie negocio={web?.negocio ?? null} />
    </>
  );
}
