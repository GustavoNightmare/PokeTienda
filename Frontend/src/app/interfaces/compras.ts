export type EstadoPedido = 'Confirmado' | 'En preparación' | 'Entregado';

export interface DatosEntrega {
  nombreDestinatario: string;
  telefono: string;
  ciudad: string;
  direccion: string;
  notas?: string | null;
}

export interface DetalleCompra {
  pokemonId: number;
  nombre: string;
  imagen: string;
  /** Precio vigente al momento de la compra; no cambia aunque cambie el catálogo. */
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
}

/** Pedido registrado en el servidor (GET /api/pedidos/mios, POST /api/pedidos). */
export interface Compras {
  id: number;
  /** Referencia legible, p. ej. PED-1001. */
  codigo: string;
  usuarioId: number;
  nombreCliente: string;
  usuarioCliente: string;
  /** AAAA-MM-DD en la zona horaria de la tienda. */
  fecha: string;
  fechaHora: string;
  estado: EstadoPedido;
  datosEntrega: DatosEntrega;
  detalles: DetalleCompra[];
  total: number;
}
