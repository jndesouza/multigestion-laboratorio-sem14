export type ModuloId =
  | 'dashboard'
  | 'farmacia'
  | 'ropa'
  | 'ferreteria'
  | 'hamburguesas'
  | 'calidad';

export interface Medicamento {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  laboratorio: string;
  precio: number;
  stock: number;
  fechaVencimiento: string;
}

export interface VentaFarmacia {
  id: string;
  medicamentoId: string;
  codigoMedicamento: string;
  nombreMedicamento: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  cliente: string;
  fecha: string;
}

export type TallaRopa = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface PrendaVerano {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  talla: TallaRopa;
  color: string;
  precio: number;
  stock: number;
}

export interface VentaRopa {
  id: string;
  prendaId: string;
  nombrePrenda: string;
  talla: TallaRopa;
  color: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  cliente: string;
  fecha: string;
}

export interface ArticuloFerreteria {
  id: string;
  codigo: string;
  descripcion: string;
  categoria: string;
  proveedor: string;
  costoUnitario: number;
  stock: number;
}

export type TipoMovimientoFerreteria = 'entrada' | 'salida';

export interface MovimientoFerreteria {
  id: string;
  articuloId: string;
  codigoArticulo: string;
  descripcionArticulo: string;
  tipo: TipoMovimientoFerreteria;
  cantidad: number;
  costoUnitario: number;
  valorMovimiento: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo: string;
  fecha: string;
}

export type CategoriaMenu = 'hamburguesa' | 'bebida' | 'complemento';

export interface ProductoMenu {
  id: string;
  nombre: string;
  categoria: CategoriaMenu;
  descripcion: string;
  precio: number;
  disponible: boolean;
  imagenUrl?: string;
}

export interface ItemCarrito {
  productoId: string;
  nombre: string;
  categoria: CategoriaMenu;
  precioUnitario: number;
  cantidad: number;
}

export type EstadoPedido = 'pendiente' | 'en_preparacion' | 'listo' | 'entregado';

export interface PedidoHamburguesa {
  id: string;
  numeroOrden: string;
  cliente: string;
  notas?: string;
  items: ItemCarrito[];
  subtotal: number;
  igv: number;
  total: number;
  estado: EstadoPedido;
  fecha: string;
}

export interface DatabaseSchema {
  medicamentos: Medicamento[];
  ventasFarmacia: VentaFarmacia[];
  prendas: PrendaVerano[];
  ventasRopa: VentaRopa[];
  articulosFerreteria: ArticuloFerreteria[];
  movimientosFerreteria: MovimientoFerreteria[];
  menuHamburguesas: ProductoMenu[];
  pedidosHamburguesas: PedidoHamburguesa[];
}

export interface DashboardResumen {
  farmacia: {
    totalMedicamentos: number;
    unidadesStock: number;
    alertasStockBajo: number;
    alertasVencidos: number;
    ingresosVentas: number;
    totalVentas: number;
  };
  ropa: {
    totalPrendas: number;
    unidadesStock: number;
    ingresosVentas: number;
    totalVentas: number;
  };
  ferreteria: {
    totalArticulos: number;
    unidadesStock: number;
    valorTotalInventario: number;
    totalMovimientos: number;
  };
  hamburguesas: {
    productosDisponibles: number;
    pedidosActivos: number;
    pedidosEntregados: number;
    ingresosTotales: number;
  };
  ingresosConsolidados: number;
}

export interface CalidadResumen {
  vitest: {
    ejecutado: boolean;
    totalPruebas: number;
    aprobadas: number;
    fallidas: number;
    fechaEjecucion: string | null;
  };
  coverage: {
    disponible: boolean;
    lineasPct: number | null;
    ramasPct: number | null;
    funcionesPct: number | null;
    sentenciasPct: number | null;
  };
  playwright: {
    ejecutado: boolean;
    totalPruebas: number;
    aprobadas: number;
    fallidas: number;
    fechaEjecucion: string | null;
  };
}
