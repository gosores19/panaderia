export type Variante = { id: number; nombre: string; unidades: number; precio: number | null };
export type Producto = { id: number; clave: string; nombre: string; descripcion: string | null; sabores: string[]; a_cotizar: boolean; activo: boolean; variantes: Variante[] };
export type Tipo = "torta" | "bocadito" | "vitrina";
export type Categoria = { id: number; nombre: string; descripcion: string | null; tipo: Tipo; productos: Producto[] };
export type Negocio = {
  nombre: string; ciudad: string; direccion: string | null; whatsapp: string | null; yape_numero: string | null; yape_titular: string | null;
  adelanto_pct: number; horas_tortas: number; horas_bocaditos: number; tope_tortas: number; tope_bocaditos: number; horas_para_pagar: number; abre: number; cierra: number; muestra: boolean;
};
export type Web = { hoy: string; negocio: Negocio; catalogo: Categoria[] };
export type Estado = "por_cotizar" | "por_confirmar" | "confirmado" | "preparando" | "listo" | "entregado" | "cancelado";
export type Item = { id: number; tipo: Tipo; nombre: string; variante: string; unidades: number; cantidad: number; precio: number | null; sabor: string | null; dedicatoria: string | null; detalle: string | null; foto?: string | null; con_foto?: boolean };
export type PedidoCliente = { id?: string; codigo: string; estado: Estado; nombre: string; fecha: string; hora: number; nota: string | null; total: number | null; adelanto: number | null; pagado: number; operacion: string | null; vence_en: string | null; motivo: string | null; items: Item[] };
export type Pedido = PedidoCliente & { id: string; origen: string; celular: string | null; creado_en: string; actualizado_en: string; pagos: { monto: number; medio: string; operacion: string | null; creado_en: string }[] };
export type DiaEspecial = { fecha: string; cerrado: boolean; tope_tortas: number | null; tope_bocaditos: number | null; motivo: string | null };
export type Datos = { hoy: string; rol: "dueno" | "personal"; negocio: Negocio & { demo: boolean }; catalogo: Categoria[]; pedidos: Pedido[]; dias: DiaEspecial[] };
