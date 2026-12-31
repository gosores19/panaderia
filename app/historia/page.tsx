import type { Metadata } from "next";
import Link from "next/link";
import { Adorno, Espiga } from "../componentes/Adornos";
import { FotoPendiente, PortadaInterior } from "../componentes/Interior";
import { Pie } from "../componentes/Marco";
import { NEGOCIO } from "@/lib/negocio";
import { cargarWeb } from "@/lib/servidor";

export const revalidate = 60;
export const metadata: Metadata = { title: `Historia, ${NEGOCIO.completo}` };

// OJO: el texto es de muestra. Reemplazarlo por la historia real que cuente el dueño (año, familia, cómo empezó).
export default async function Historia() {
  const web = await cargarWeb();
  return (
    <>
      <PortadaInterior titulo="Nuestra historia" bajada="Panadería y pastelería de barrio en Huancayo." foto="/fotos/paginas/brownie-cerca.jpg" enfoque="center 55%" muestra={web?.negocio.muestra ?? true} />
      <main>
        <section className="ancho relato">
          <div className="relato-texto">
            <Espiga />
            <h2 className="deco rojo">Hecho a mano, cada día</h2>
            <p>En {NEGOCIO.nombre} el pan sale del horno para el desayuno y, mientras tanto, se preparan las tortas y los bocaditos que alguien recogerá para su celebración.</p>
            <p>Cada torta lleva el mensaje que nos pides, escrito a mano en la tapa de la caja. Cada bandeja de bocaditos se arma pensando en la mesa donde va a lucir.</p>
            <p>Queremos que pedir sea tan fácil como comerlo: eliges en la web, dejas tu adelanto y recoges a la hora que te acomoda.</p>
            <Link className="boton redondo" href="/contacto">Contáctanos</Link>
          </div>
          <div className="galeria">
            <div>
              <img src="/fotos/paginas/brownie-dedicatoria.jpg" alt="Brownie en caja con dedicatoria escrita a mano" loading="lazy" />
              <FotoPendiente texto="Aquí va una foto del local" />
            </div>
            <div>
              <img src="/fotos/paginas/galletas.jpg" alt="Galletas rellenas de mermelada y bañadas en chocolate con maní" loading="lazy" />
              <img src="/fotos/paginas/mesa-bocaditos.jpg" alt="Mesa de bocaditos para un evento" loading="lazy" />
              <FotoPendiente texto="Aquí va una foto del equipo en el horno" />
            </div>
          </div>
        </section>

        <section className="oscura">
          <div className="ancho">
            <h2 className="deco">Horneando para tus fechas importantes</h2>
            <p>Cumpleaños, bautizos, aniversarios y fin de año. Nos gusta ser parte de esos momentos con una torta bien hecha y una mesa de bocaditos que se acaba primero.</p>
            <Adorno />
          </div>
          <div className="ancho mosaico">
            <img className="m1" src="/fotos/paginas/galletas.jpg" alt="Galletas surtidas en bandeja" loading="lazy" />
            <div className="m2 sello"><img src="/logo.webp" width={368} height={295} alt={NEGOCIO.completo} loading="lazy" /></div>
            <img className="m3" src="/fotos/paginas/brownie-cerca.jpg" alt="Brownie decorado con grageas y confites" loading="lazy" />
            <div className="m4 con-foto"><img src="/fotos/paginas/mesa-bocaditos.jpg" alt="" loading="lazy" /><p><strong>{NEGOCIO.nombre}</strong><span>Panadería y pastelería en {NEGOCIO.ciudad}</span></p></div>
            <div className="m5 con-foto"><img src="/fotos/paginas/galletas.jpg" alt="" loading="lazy" /><p><strong>Mira todo lo que preparamos</strong><Link className="boton redondo" href="/productos">Ver productos</Link></p></div>
          </div>
        </section>
      </main>
      <Pie negocio={web?.negocio ?? null} />
    </>
  );
}
