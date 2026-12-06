/** Contrato de GET /api/reportes/ventas (solo administrador). */
export interface ReporteVentas {
  desde: string;
  hasta: string;
  dias: number;
  resumen: {
    ingresos: number;
    pedidos: number;
    unidades: number;
    clientes: number;
    ticketPromedio: number;
    ingresosPeriodoAnterior: number;
    variacionIngresos: number | null;
  };
  porDia: { fecha: string; ingresos: number; pedidos: number; unidades: number }[];
  topPokemons: { pokemonId: number; nombre: string; imagen: string; spriteFrente: string | null; unidades: number; ingresos: number }[];
  porTipo: { tipo: string; color: string; unidades: number; ingresos: number }[];
  porEstado: { estado: string; pedidos: number }[];
  stockBajo: { pokemonId: number; nombre: string; stock: number }[];
}
