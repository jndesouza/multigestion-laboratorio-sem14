import { describe, expect, it } from 'vitest';
import {
  aplicarMovimientoFerreteria,
  calcularValorTotalInventario,
  calcularValorizacionProducto,
  filtrarArticulosFerreteria,
  validarArticuloFerreteria,
} from '../../src/domain/ferreteria.ts';
import type { ArticuloFerreteria } from '../../src/domain/types.ts';

const ARTICULOS: ArticuloFerreteria[] = [
  {
    id: 'fer-1',
    codigo: 'FER-301',
    descripcion: 'Taladro Percutor 750W',
    categoria: 'Herramientas Eléctricas',
    proveedor: 'Bosch Perú',
    costoUnitario: 245.5,
    stock: 4,
  },
  {
    id: 'fer-2',
    codigo: 'FER-302',
    descripcion: 'Cemento Portland 42.5kg',
    categoria: 'Construcción',
    proveedor: 'UNACEM',
    costoUnitario: 29.5,
    stock: 20,
  },
];

describe('Módulo 3: Ferretería Valorizada (Pruebas de Caja Blanca)', () => {
  it('valida campos obligatorios y límites numéricos del artículo', () => {
    const invalido = validarArticuloFerreteria({
      codigo: 'F',
      descripcion: 'AB',
      categoria: '',
      proveedor: '',
      costoUnitario: 0,
      stock: -3,
    });
    expect(invalido.valid).toBe(false);
    expect(Object.keys(invalido.errors)).toEqual([
      'codigo',
      'descripcion',
      'categoria',
      'proveedor',
      'costoUnitario',
      'stock',
    ]);

    const valido = validarArticuloFerreteria({
      codigo: 'FER-500',
      descripcion: 'Esmeril Angular',
      categoria: 'Herramientas',
      proveedor: 'Makita',
      costoUnitario: 199.9,
      stock: 5,
    });
    expect(valido.valid).toBe(true);
  });

  it('calcula la valorización individual con redondeo monetario y maneja valores negativos', () => {
    expect(calcularValorizacionProducto(4, 245.5)).toBe(982);
    expect(calcularValorizacionProducto(3, 19.99)).toBe(59.97);
    expect(calcularValorizacionProducto(-2, 10)).toBe(0);
  });

  it('calcula el valor total acumulado del inventario de ferretería', () => {
    expect(calcularValorTotalInventario(ARTICULOS)).toBe(1572);
    expect(calcularValorTotalInventario([])).toBe(0);
  });

  it('procesa movimiento de entrada incrementando stock y recalculando valorización', () => {
    const res = aplicarMovimientoFerreteria(
      ARTICULOS[0],
      'entrada',
      6,
      'Compra orden OC-100'
    );
    expect(res).toEqual({
      ok: true,
      stockAnterior: 4,
      stockNuevo: 10,
      valorMovimiento: 1473,
      nuevaValorizacionProducto: 2455,
    });
  });

  it('procesa salida válida y rechaza salidas que exceden el stock disponible', () => {
    const valida = aplicarMovimientoFerreteria(
      ARTICULOS[1],
      'salida',
      5,
      'Despacho obra sur'
    );
    expect(valida.ok).toBe(true);
    if (valida.ok) {
      expect(valida.stockNuevo).toBe(15);
      expect(valida.valorMovimiento).toBe(147.5);
    }

    const excedida = aplicarMovimientoFerreteria(
      ARTICULOS[0],
      'salida',
      10,
      'Despacho excesivo'
    );
    expect(excedida.ok).toBe(false);
  });

  it('rechaza movimientos con tipo inválido, cantidad no entera o motivo corto', () => {
    expect(
      aplicarMovimientoFerreteria(ARTICULOS[0], 'ajuste' as 'entrada', 2, 'Motivo').ok
    ).toBe(false);
    expect(
      aplicarMovimientoFerreteria(ARTICULOS[0], 'entrada', 0, 'Motivo válido').ok
    ).toBe(false);
    expect(aplicarMovimientoFerreteria(ARTICULOS[0], 'entrada', 2, 'OK').ok).toBe(false);
  });

  it('filtra artículos por búsqueda de texto y categoría', () => {
    expect(filtrarArticulosFerreteria(ARTICULOS, 'bosch', 'todas')).toHaveLength(1);
    expect(filtrarArticulosFerreteria(ARTICULOS, '', 'Construcción')).toHaveLength(1);
  });
});
