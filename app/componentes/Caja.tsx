// Letra de plumón negro repasada con resaltador, como la escriben en la tapa de cada caja
export function Letra({ texto }: { texto: string }) {
  return <span className="letra"><span aria-hidden="true">{texto}</span><b>{texto}</b></span>;
}
