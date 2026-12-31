import type { Metadata } from "next";
import Link from "next/link";
import { Adorno, Espiga } from "../componentes/Adornos";
import { FotoPendiente, PortadaInterior } from "../componentes/Interior";
import { Pie } from "../componentes/Marco";
import { Acerca, Desliza, Flota, Frase, Sube, Titulo } from "../componentes/Mueve";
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
      <main className="con-flotantes">
        <section className="ancho relato">
          <div className="relato-texto">
            <Sube><Espiga /></Sube>
            <Titulo className="deco rojo" texto="Hecho a mano, cada día" />
            <Sube como="p" demora={0.15}>En {NEGOCIO.nombre} el pan sale del horno para el desayuno y, mientras tanto, se preparan las tortas y los bocaditos que alguien recogerá para su celebración.</Sube>
            <Sube como="p" demora={0.25}>Cada torta lleva el mensaje que nos pides, escrito a mano en la tapa de la caja. Cada bandeja de bocaditos se arma pensando en la mesa donde va a lucir.</Sube>
            <Sube como="p" demora={0.35}>Queremos que pedir sea tan fácil como comerlo: eliges en la web, dejas tu adelanto y recoges a la hora que te acomoda.</Sube>
            <Sube demora={0.45}><Link className="boton redondo" href="/contacto">Contáctanos</Link></Sube>
          </div>
          <div className="galeria">
            <Flota className="f-choco-galeria" src="/fotos/paginas/flota-galleta-chocolate.webp" sube={160} gira={20} angulo={10} />
            <Desliza desde={70} hasta={-70}>
              <img src="/fotos/paginas/brownie-dedicatoria.jpg" alt="Brownie en caja con dedicatoria escrita a mano" loading="lazy" />
              <FotoPendiente texto="Aquí va una foto del local" />
            </Desliza>
            <Desliza desde={-30} hasta={30}>
              <img src="/fotos/paginas/galletas.jpg" alt="Galletas rellenas de mermelada y bañadas en chocolate con maní" loading="lazy" />
              <img src="/fotos/paginas/mesa-bocaditos.jpg" alt="Mesa de bocaditos para un evento" loading="lazy" />
              <FotoPendiente texto="Aquí va una foto del equipo en el horno" />
            </Desliza>
          </div>
        </section>

        <section className="oscura">
          <Flota className="f-brownie-oscura" src="/fotos/paginas/flota-brownie.webp" sube={110} gira={24} angulo={6} />
          <Flota className="f-flor-oscura" src="/fotos/paginas/flota-galleta-flor.webp" sube={190} gira={26} angulo={-10} />
          <div className="ancho oscura-texto">
            <Titulo className="deco" texto="Horneando para tus fechas importantes" />
            <Frase texto="Cumpleaños, bautizos, aniversarios y fin de año. Nos gusta ser parte de esos momentos con una torta bien hecha y una mesa de bocaditos que se acaba primero." />
            <Sube><Adorno /></Sube>
          </div>
          <div className="ancho mosaico">
            <Sube className="m1"><Acerca className="llena" src="/fotos/paginas/galletas.jpg" alt="Galletas surtidas en bandeja" /></Sube>
            <Sube className="m2 sello" demora={0.12}><img src="/logo.webp" width={368} height={295} alt={NEGOCIO.completo} loading="lazy" /></Sube>
            <Sube className="m3" demora={0.24}><Acerca className="llena" src="/fotos/paginas/brownie-cerca.jpg" alt="Brownie decorado con grageas y confites" /></Sube>
            <Sube className="m4 con-foto"><Acerca src="/fotos/paginas/mesa-bocaditos.jpg" alt="" /><p><strong>{NEGOCIO.nombre}</strong><span>Panadería y pastelería en {NEGOCIO.ciudad}</span></p></Sube>
            <Sube className="m5 con-foto" demora={0.15}><Acerca src="/fotos/paginas/galletas.jpg" alt="" /><p><strong>Mira todo lo que preparamos</strong><Link className="boton redondo" href="/productos">Ver productos</Link></p></Sube>
          </div>
        </section>
      </main>
      <Pie negocio={web?.negocio ?? null} />
    </>
  );
}
