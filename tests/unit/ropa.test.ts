import { describe, expect, it } from 'vitest';
import {
  calcularResumenInventarioRopa,
  calcularVentaRopa,
  filtrarPrendas,
  validarPrenda,
} from '../../src/domain/ropa.ts';
import type { PrendaVerano } from '../../src/domain/types.ts';

const PRENDAS: PrendaVerano[] = [
  {
    id: 'rop-1',
    codigo: 'VER-201',
    nombre: 'Camisa Lino Brisa',
    categoria: 'Camisas',
    talla: 'M',
    color: 'Blanco Arena',
    precio: 89.9,
    stock: 10,
  },
  {
    id: 'rop-2',
    codigo: 'VER-202',
    nombre: 'Short Playa Palmeras',
    categoria: 'Shorts',
    talla: 'L',
    color: 'Azul Marino',
    precio: 64.5,
    stock: 5,
  },
  {
    id: 'rop-3',
    codigo: 'VER-203',
    nombre: 'Vestido Sol Pima',
    categoria: 'Vestidos',
    talla: 'S',
    color: 'Coral',
    precio: 120.0,
    stock: 3,
  },
];

describe('Módulo 2: Ropa de Verano (Pruebas de Caja Blanca)', () => {
  it('valida campos obligatorios, talla permitida, precio positivo y stock entero', () => {
    const invalida = validarPrenda({
      codigo: '',
      nombre: 'A',
      categoria: '',
      talla: 'XXL' as 'XL',
      color: '',
      precio: -5,
      stock: 1.5,
    });
    expect(invalida.valid).toBe(false);
    expect(Object.keys(invalida.errors)).toEqual([
      'codigo',
      'nombre',
      'categoria',
      'talla',
      'color',
      'precio',
      'stock',
    ]);

    const valida = validarPrenda({
      codigo: 'VER-300',
      nombre: 'Polo Verano',
      categoria: 'Polos',
      talla: 'L',
      color: 'Celeste',
      precio: 49.9,
      stock: 12,
    });
    expect(valida.valid).toBe(true);
  });

  it('filtra prendas por texto libre en nombre, código o color', () => {
    expect(filtrarPrendas(PRENDAS, { query: 'lino' })).toHaveLength(1);
    expect(filtrarPrendas(PRENDAS, { query: 'VER-202' })).toHaveLength(1);
    expect(filtrarPrendas(PRENDAS, { query: 'coral' })).toHaveLength(1);
  });

  it('aplica filtros combinados de categoría, talla y color', () => {
    const res = filtrarPrendas(PRENDAS, {
      categoria: 'Shorts',
      talla: 'L',
      color: 'Azul Marino',
    });
    expect(res).toHaveLength(1);
    expect(res[0].id).toBe('rop-2');

    const vacio = filtrarPrendas(PRENDAS, { categoria: 'Shorts', talla: 'S' });
    expect(vacio).toHaveLength(0);
  });

  it('rechaza ventas con cantidad inválida o superior al stock disponible', () => {
    expect(calcularVentaRopa(PRENDAS[1], 0).ok).toBe(false);
    expect(calcularVentaRopa(PRENDAS[1], 6).ok).toBe(false);
  });

  it('calcula correctamente el total en S/ y el stock restante tras venta válida', () => {
    const res = calcularVentaRopa(PRENDAS[0], 3);
    expect(res).toEqual({ ok: true, total: 269.7, nuevoStock: 7 });
  });

  it('calcula el resumen consolidado del inventario de ropa', () => {
    const resumen = calcularResumenInventarioRopa(PRENDAS);
    expect(resumen.totalPrendas).toBe(3);
    expect(resumen.totalUnidades).toBe(18);
    expect(resumen.valorCatalogo).toBe(1581.5);
    expect(resumen.categoriasUnicas).toEqual(['Camisas', 'Shorts', 'Vestidos']);
  });
});
