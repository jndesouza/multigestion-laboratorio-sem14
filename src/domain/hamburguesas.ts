import type {
  CategoriaMenu,
  EstadoPedido,
  ItemCarrito,
  PedidoHamburguesa,
  ProductoMenu,
} from './types.ts';
import { redondearMoneda } from './formatters.ts';
import type { ValidationResult } from './farmacia.ts';

export const ESTADOS_PEDIDO_ORDEN: readonly EstadoPedido[] = [
  'pendiente',
  'en_preparacion',
  'listo',
  'entregado',
];

export const ETIQUETAS_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
};

export const ETIQUETAS_CATEGORIA_MENU: Record<CategoriaMenu, string> = {
  hamburguesa: 'Hamburguesas',
  bebida: 'Bebidas',
  complemento: 'Complementos',
};

export interface ProductoMenuInput {
  nombre: string;
  categoria: CategoriaMenu;
  descripcion: string;
  precio: number;
  disponible: boolean;
}

export function validarProductoMenu(input: ProductoMenuInput): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.nombre || input.nombre.trim().length < 2) {
    errors.nombre = 'El nombre del producto es obligatorio.';
  }
  if (!['hamburguesa', 'bebida', 'complemento'].includes(input.categoria)) {
    errors.categoria = 'Categoría de menú inválida.';
  }
  if (!input.descripcion || input.descripcion.trim().length < 3) {
    errors.descripcion = 'La descripción es obligatoria.';
  }
  if (typeof input.precio !== 'number' || !Number.isFinite(input.precio) || input.precio <= 0) {
    errors.precio = 'El precio debe ser mayor a S/ 0.00.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function agregarItemCarrito(
  carrito: ItemCarrito[],
  producto: ProductoMenu,
  cantidad: number = 1
): ItemCarrito[] {
  if (!producto.disponible || !Number.isInteger(cantidad) || cantidad <= 0) {
    return carrito;
  }
  const existente = carrito.find((item) => item.productoId === producto.id);
  if (existente) {
    return carrito.map((item) =>
      item.productoId === producto.id
        ? { ...item, cantidad: item.cantidad + cantidad }
        : item
    );
  }
  return [
    ...carrito,
    {
      productoId: producto.id,
      nombre: producto.nombre,
      categoria: producto.categoria,
      precioUnitario: producto.precio,
      cantidad,
    },
  ];
}

export function actualizarCantidadCarrito(
  carrito: ItemCarrito[],
  productoId: string,
  nuevaCantidad: number
): ItemCarrito[] {
  if (!Number.isInteger(nuevaCantidad) || nuevaCantidad <= 0) {
    return carrito.filter((item) => item.productoId !== productoId);
  }
  return carrito.map((item) =>
    item.productoId === productoId ? { ...item, cantidad: nuevaCantidad } : item
  );
}

export function calcularTotalCarrito(carrito: ItemCarrito[]) {
  const total = redondearMoneda(
    carrito.reduce((acc, item) => acc + item.precioUnitario * item.cantidad, 0)
  );
  const subtotal = redondearMoneda(total / 1.18);
  const igv = redondearMoneda(total - subtotal);
  const cantidadItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  return { subtotal, igv, total, cantidadItems };
}

export function validarPedido(cliente: string, carrito: ItemCarrito[]): ValidationResult {
  const errors: Record<string, string> = {};
  if (!cliente || cliente.trim().length < 2) {
    errors.cliente = 'El nombre del cliente es obligatorio (mínimo 2 caracteres).';
  }
  if (!Array.isArray(carrito) || carrito.length === 0) {
    errors.carrito = 'Agrega al menos un producto al carrito antes de confirmar.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function obtenerSiguienteEstadoPedido(estadoActual: EstadoPedido): EstadoPedido | null {
  const idx = ESTADOS_PEDIDO_ORDEN.indexOf(estadoActual);
  if (idx === -1 || idx >= ESTADOS_PEDIDO_ORDEN.length - 1) {
    return null;
  }
  return ESTADOS_PEDIDO_ORDEN[idx + 1];
}

export function puedeTransicionarEstado(
  actual: EstadoPedido,
  destino: EstadoPedido
): boolean {
  const idxActual = ESTADOS_PEDIDO_ORDEN.indexOf(actual);
  const idxDestino = ESTADOS_PEDIDO_ORDEN.indexOf(destino);
  if (idxActual === -1 || idxDestino === -1) return false;
  return idxDestino > idxActual;
}

export function calcularEstadisticasPedidos(pedidos: PedidoHamburguesa[]) {
  const totalPedidos = pedidos.length;
  const pendientes = pedidos.filter((p) => p.estado === 'pendiente').length;
  const enPreparacion = pedidos.filter((p) => p.estado === 'en_preparacion').length;
  const listos = pedidos.filter((p) => p.estado === 'listo').length;
  const entregados = pedidos.filter((p) => p.estado === 'entregado').length;
  const ingresosTotales = redondearMoneda(pedidos.reduce((acc, p) => acc + p.total, 0));
  const ingresosEntregados = redondearMoneda(
    pedidos.filter((p) => p.estado === 'entregado').reduce((acc, p) => acc + p.total, 0)
  );
  return {
    totalPedidos,
    pendientes,
    enPreparacion,
    listos,
    entregados,
    ingresosTotales,
    ingresosEntregados,
  };
}
