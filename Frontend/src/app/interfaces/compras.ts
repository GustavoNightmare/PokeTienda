export type EstadoPedido = 'Confirmado' | 'En preparación' | 'Entregado';

export interface DatosEntrega {
  nombreDestinatario: string;
  telefono: string;
  ciudad: string;
  direccion: string;
  notas?: string;
}

export interface DetalleCompra {
  pokemonId: number;
  nombre: string;
  imagen: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
}

export interface Compras {
  id: string;
  usuarioId: number;
  nombreCliente: string;
  usuarioCliente: string;
  fecha: string;
  estado: EstadoPedido;
  datosEntrega: DatosEntrega;
  detalles: DetalleCompra[];
  total: number;
}
