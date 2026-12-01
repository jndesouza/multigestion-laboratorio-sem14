import { describe, expect, it } from 'vitest';
import {
  calcularVentaFarmacia,
  diasParaVencer,
  esStockBajo,
  estaPorVencer,
  estaVencido,
  filtrarMedicamentos,
  obtenerAlertasFarmacia,
  validarMedicamento,
} from '../../src/domain/farmacia.ts';
import type { Medicamento } from '../../src/domain/types.ts';

const MED_VIGENTE: Medicamento = {
  id: 'med-1',
  codigo: 'FAR-101',
  nombre: 'Paracetamol 500 mg',
  categoria: 'Analgésicos',
  laboratorio: 'Genfar',
  precio: 12.5,
  stock: 20,
  fechaVencimiento: '2027-06-15',
};

const MED_VENCIDO: Medicamento = {
  ...MED_VIGENTE,
  id: 'med-2',
  codigo: 'FAR-102',
  nombre: 'Amoxicilina Vencida',
  stock: 15,
  fechaVencimiento: '2026-09-01',
};

const MED_STOCK_BAJO: Medicamento = {
  ...MED_VIGENTE,
  id: 'med-3',
  codigo: 'FAR-103',
  nombre: 'Azitromicina 500 mg',
  stock: 10,
  fechaVencimiento: '2026-12-15',
};

describe('Módulo 1: Farmacia (Pruebas de Caja Blanca)', () => {
  it('valida todas las ramas de entrada obligatoria y límites en validarMedicamento', () => {
    const invalido = validarMedicamento({
      codigo: 'A',
      nombre: '',
      categoria: '',
      laboratorio: '',
      precio: 0,
      stock: -1,
      fechaVencimiento: '2026/12/01',
    });
    expect(invalido.valid).toBe(false);
    expect(Object.keys(invalido.errors)).toEqual([
      'codigo',
      'nombre',
      'categoria',
      'laboratorio',
      'precio',
      'stock',
      'fechaVencimiento',
    ]);

    const valido = validarMedicamento({
      codigo: 'FAR-200',
      nombre: 'Naproxeno',
      categoria: 'Analgésicos',
      laboratorio: 'Portugal',
      precio: 15.9,
      stock: 0,
      fechaVencimiento: '2027-11-30',
    });
    expect(valido.valid).toBe(true);
    expect(valido.errors).toEqual({});
  });

  it('evalúa correctamente días para vencer, vencido y por vencer en límites exactos', () => {
    const ref = '2026-11-30';
    expect(diasParaVencer('2026-11-29', ref)).toBe(-1);
    expect(estaVencido('2026-11-29', ref)).toBe(true);
    expect(estaVencido('2026-11-30', ref)).toBe(false);
    expect(estaPorVencer('2026-12-30', ref, 30)).toBe(true);
    expect(estaPorVencer('2026-12-31', ref, 30)).toBe(false);
  });

  it('detecta el umbral exacto de stock bajo (<= 10 vs 11)', () => {
    expect(esStockBajo(0)).toBe(true);
    expect(esStockBajo(10)).toBe(true);
    expect(esStockBajo(11)).toBe(false);
    expect(esStockBajo(-1)).toBe(false);
  });

  it('agrupa alertas de medicamentos vencidos, por vencer y stock bajo', () => {
    const alertas = obtenerAlertasFarmacia(
      [MED_VIGENTE, MED_VENCIDO, MED_STOCK_BAJO],
      '2026-11-30'
    );
    expect(alertas.vencidos.map((m) => m.id)).toEqual(['med-2']);
    expect(alertas.stockBajo.map((m) => m.id)).toEqual(['med-3']);
    expect(alertas.porVencer.map((m) => m.id)).toEqual(['med-3']);
  });

  it('rechaza ventas por cantidad inválida, medicamento vencido o stock insuficiente', () => {
    const cantInvalida = calcularVentaFarmacia(MED_VIGENTE, 0, '2026-11-30');
    expect(cantInvalida.ok).toBe(false);

    const medVencido = calcularVentaFarmacia(MED_VENCIDO, 2, '2026-11-30');
    expect(medVencido.ok).toBe(false);

    const sinStock = calcularVentaFarmacia(MED_VIGENTE, 21, '2026-11-30');
    expect(sinStock.ok).toBe(false);
  });

  it('calcula total exacto en S/ y descuenta stock en venta válida', () => {
    const res = calcularVentaFarmacia(MED_VIGENTE, 3, '2026-11-30');
    expect(res).toEqual({ ok: true, total: 37.5, nuevoStock: 17 });
  });

  it('filtra medicamentos por texto y por cada rama de estado', () => {
    const lista = [MED_VIGENTE, MED_VENCIDO, MED_STOCK_BAJO];
    expect(filtrarMedicamentos(lista, 'azitromicina', 'todos', '2026-11-30')).toHaveLength(1);
    expect(filtrarMedicamentos(lista, '', 'vencidos', '2026-11-30')).toHaveLength(1);
    expect(filtrarMedicamentos(lista, '', 'stock_bajo', '2026-11-30')).toHaveLength(1);
    expect(filtrarMedicamentos(lista, '', 'vigentes', '2026-11-30')).toHaveLength(2);
  });
});
