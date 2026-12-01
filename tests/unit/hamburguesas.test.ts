import { describe, expect, it } from 'vitest';
import {
  actualizarCantidadCarrito,
  agregarItemCarrito,
  calcularEstadisticasPedidos,
  calcularTotalCarrito,
  obtenerSiguienteEstadoPedido,
  puedeTransicionarEstado,
  validarPedido,
  validarProductoMenu,
} from '../../src/domain/hamburguesas.ts';
import type { PedidoHamburguesa, ProductoMenu } from '../../src/domain/types.ts';

const BURGER: ProductoMenu = {
  id: 'ham-1',
  nombre: 'Clásica Parrillera',
  categoria: 'hamburguesa',
  descripcion: 'Carne angus y queso cheddar',
  precio: 22.9,
  disponible: true,
};

const BEBIDA: ProductoMenu = {
  id: 'ham-4',
  nombre: 'Limonada 500ml',
  categoria: 'bebida',
  descripcion: 'Limonada fresca',
  precio: 9.5,
  disponible: true,
};

describe('Módulo 4: Hamburguesas y Pedidos (Pruebas de Caja Blanca)', () => {
  it('agrega, acumula y actualiza cantidades en el carrito de forma inmutable', () => {
    let carrito = agregarItemCarrito([], BURGER, 1);
    carrito = agregarItemCarrito(carrito, BURGER, 2);
    carrito = agregarItemCarrito(carrito, BEBIDA, 1);
    expect(carrito).toHaveLength(2);
    expect(carrito[0].cantidad).toBe(3);

    carrito = actualizarCantidadCarrito(carrito, 'ham-1', 1);
    expect(carrito[0].cantidad).toBe(1);

    carrito = actualizarCantidadCarrito(carrito, 'ham-4', 0);
    expect(carrito).toHaveLength(1);
  });

  it('ignora productos no disponibles o cantidades inválidas al agregar al carrito', () => {
    const noDisponible: ProductoMenu = { ...BURGER, disponible: false };
    expect(agregarItemCarrito([], noDisponible, 1)).toEqual([]);
    expect(agregarItemCarrito([], BURGER, 0)).toEqual([]);
  });

  it('calcula correctamente total, subtotal gravado e IGV del carrito', () => {
    const carrito = agregarItemCarrito(agregarItemCarrito([], BURGER, 2), BEBIDA, 1);
    const totales = calcularTotalCarrito(carrito);
    // 2 * 22.90 + 9.50 = 55.30
    expect(totales.total).toBe(55.3);
    expect(totales.subtotal).toBe(46.86);
    expect(totales.igv).toBe(8.44);
    expect(totales.cantidadItems).toBe(3);
  });

  it('valida cliente obligatorio y carrito no vacío antes de crear pedido', () => {
    expect(validarPedido('', []).valid).toBe(false);
    expect(validarPedido('Ana', []).valid).toBe(false);
    const carrito = agregarItemCarrito([], BURGER, 1);
    expect(validarPedido('Ana', carrito).valid).toBe(true);
  });

  it('controla transiciones válidas e inválidas de la máquina de estados del pedido', () => {
    expect(obtenerSiguienteEstadoPedido('pendiente')).toBe('en_preparacion');
    expect(obtenerSiguienteEstadoPedido('en_preparacion')).toBe('listo');
    expect(obtenerSiguienteEstadoPedido('listo')).toBe('entregado');
    expect(obtenerSiguienteEstadoPedido('entregado')).toBeNull();

    expect(puedeTransicionarEstado('pendiente', 'en_preparacion')).toBe(true);
    expect(puedeTransicionarEstado('listo', 'pendiente')).toBe(false);
    expect(puedeTransicionarEstado('entregado', 'entregado')).toBe(false);
  });

  it('valida nuevos ítems del menú y calcula estadísticas de pedidos', () => {
    expect(
      validarProductoMenu({
        nombre: 'A',
        categoria: 'hamburguesa',
        descripcion: 'x',
        precio: 0,
        disponible: true,
      }).valid
    ).toBe(false);

    const pedidos: PedidoHamburguesa[] = [
      {
        id: 'p1',
        numeroOrden: 'ORD-001',
        cliente: 'Luis',
        items: [],
        subtotal: 20,
        igv: 3.6,
        total: 23.6,
        estado: 'pendiente',
        fecha: '2026-11-30T10:00:00Z',
      },
      {
        id: 'p2',
        numeroOrden: 'ORD-002',
        cliente: 'Elena',
        items: [],
        subtotal: 40,
        igv: 7.2,
        total: 47.2,
        estado: 'entregado',
        fecha: '2026-11-30T11:00:00Z',
      },
    ];
    const stats = calcularEstadisticasPedidos(pedidos);
    expect(stats.totalPedidos).toBe(2);
    expect(stats.pendientes).toBe(1);
    expect(stats.entregados).toBe(1);
    expect(stats.ingresosTotales).toBe(70.8);
    expect(stats.ingresosEntregados).toBe(47.2);
  });
});
