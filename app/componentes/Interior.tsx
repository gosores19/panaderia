import { Adorno } from "./Adornos";
import { AvisoMuestra, Cabecera } from "./Marco";

// Portada de las páginas internas: foto oscura a lo ancho, título decorativo a la izquierda
export function PortadaInterior({ titulo, bajada, foto, enfoque = "center", muestra = true }: { titulo: string; bajada: string; foto: string; enfoque?: string; muestra?: boolean }) {
  return (
    <>
      {muestra && <AvisoMuestra />}
      <div className="portada-interior">
        <img className="pi-fondo" src={foto} alt="" aria-hidden="true" />
        <img className="pi-foto" src={foto} alt="" aria-hidden="true" style={{ objectPosition: enfoque }} />
        <Cabecera muestra={false} sobreFoto />
        <div className="ancho pi-texto">
          <h1 className="deco">{titulo}</h1>
          <Adorno />
          <p>{bajada}</p>
        </div>
      </div>
    </>
  );
}

// Espacio para una foto que todavía no llega
export function FotoPendiente({ texto, className = "" }: { texto: string; className?: string }) {
  return <div className={`foto-pendiente ${className}`}><span>{texto}</span></div>;
}
