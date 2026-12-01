import type {
  ArticuloFerreteria,
  CalidadResumen,
  DashboardResumen,
  EstadoPedido,
  ItemCarrito,
  Medicamento,
  MovimientoFerreteria,
  PedidoHamburguesa,
  PrendaVerano,
  ProductoMenu,
  TipoMovimientoFerreteria,
  VentaFarmacia,
  VentaRopa,
} from '../domain/types.ts';
import type { MedicamentoInput } from '../domain/farmacia.ts';
import type { PrendaInput } from '../domain/ropa.ts';
import type { ArticuloFerreteriaInput } from '../domain/ferreteria.ts';
import type { ProductoMenuInput } from '../domain/hamburguesas.ts';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailsMsg =
      payload?.details && typeof payload.details === 'object'
        ? Object.values(payload.details).join(' ')
        : '';
    const msg =
      detailsMsg ||
      (typeof payload?.error === 'string' ? payload.error : null) ||
      `Error HTTP ${res.status}`;
    throw new Error(msg);
  }
  return payload as T;
}

export const api = {
  getDashboard: () => request<DashboardResumen>('/api/dashboard'),
  resetDemo: () => request<{ message: string }>('/api/reset-demo', { method: 'POST' }),

  // Módulo 1: Farmacia
  getMedicamentos: () => request<Medicamento[]>('/api/farmacia/medicamentos'),
  createMedicamento: (data: MedicamentoInput) =>
    request<Medicamento>('/api/farmacia/medicamentos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateMedicamento: (id: string, data: MedicamentoInput) =>
    request<Medicamento>(`/api/farmacia/medicamentos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteMedicamento: (id: string) =>
    request<{ deleted: boolean }>(`/api/farmacia/medicamentos/${id}`, {
      method: 'DELETE',
    }),
  getVentasFarmacia: () => request<VentaFarmacia[]>('/api/farmacia/ventas'),
  registrarVentaFarmacia: (data: {
    medicamentoId: string;
    cantidad: number;
    cliente: string;
  }) =>
    request<{ venta: VentaFarmacia; medicamento: Medicamento }>('/api/farmacia/ventas', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Módulo 2: Ropa de Verano
  getPrendas: () => request<PrendaVerano[]>('/api/ropa/prendas'),
  createPrenda: (data: PrendaInput) =>
    request<PrendaVerano>('/api/ropa/prendas', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updatePrenda: (id: string, data: PrendaInput) =>
    request<PrendaVerano>(`/api/ropa/prendas/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deletePrenda: (id: string) =>
    request<{ deleted: boolean }>(`/api/ropa/prendas/${id}`, {
      method: 'DELETE',
    }),
  getVentasRopa: () => request<VentaRopa[]>('/api/ropa/ventas'),
  registrarVentaRopa: (data: { prendaId: string; cantidad: number; cliente: string }) =>
    request<{ venta: VentaRopa; prenda: PrendaVerano }>('/api/ropa/ventas', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Módulo 3: Ferretería
  getArticulosFerreteria: () =>
    request<ArticuloFerreteria[]>('/api/ferreteria/articulos'),
  createArticuloFerreteria: (data: ArticuloFerreteriaInput) =>
    request<ArticuloFerreteria>('/api/ferreteria/articulos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateArticuloFerreteria: (id: string, data: ArticuloFerreteriaInput) =>
    request<ArticuloFerreteria>(`/api/ferreteria/articulos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteArticuloFerreteria: (id: string) =>
    request<{ deleted: boolean }>(`/api/ferreteria/articulos/${id}`, {
      method: 'DELETE',
    }),
  getMovimientosFerreteria: () =>
    request<MovimientoFerreteria[]>('/api/ferreteria/movimientos'),
  registrarMovimientoFerreteria: (data: {
    articuloId: string;
    tipo: TipoMovimientoFerreteria;
    cantidad: number;
    motivo: string;
  }) =>
    request<{ movimiento: MovimientoFerreteria; articulo: ArticuloFerreteria }>(
      '/api/ferreteria/movimientos',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  // Módulo 4: Hamburguesas
  getMenuHamburguesas: () => request<ProductoMenu[]>('/api/hamburguesas/menu'),
  createProductoMenu: (data: ProductoMenuInput) =>
    request<ProductoMenu>('/api/hamburguesas/menu', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getPedidosHamburguesas: () =>
    request<PedidoHamburguesa[]>('/api/hamburguesas/pedidos'),
  crearPedidoHamburguesa: (data: {
    cliente: string;
    notas?: string;
    items: ItemCarrito[];
  }) =>
    request<PedidoHamburguesa>('/api/hamburguesas/pedidos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  avanzarEstadoPedido: (id: string, estado: EstadoPedido) =>
    request<PedidoHamburguesa>(`/api/hamburguesas/pedidos/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    }),

  // Calidad y DevOps
  getCalidadResumen: () => request<CalidadResumen>('/api/calidad/resumen'),
};
