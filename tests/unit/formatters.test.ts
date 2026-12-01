import { describe, expect, it } from 'vitest';
import {
  formatearFechaCorta,
  formatearFechaHora,
  formatearSoles,
  redondearMoneda,
} from '../../src/domain/formatters.ts';

describe('Utilidades de formato y redondeo monetario (S/)', () => {
  it('redondea correctamente valores flotantes y maneja valores no finitos', () => {
    expect(redondearMoneda(12.345)).toBe(12.35);
    expect(redondearMoneda(Number.NaN)).toBe(0);
    expect(redondearMoneda(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('formatea montos en Soles peruanos con dos decimales', () => {
    expect(formatearSoles(1250.5)).toBe('S/ 1,250.50');
    expect(formatearSoles(0)).toBe('S/ 0.00');
  });

  it('formatea fechas ISO cortas y fecha-hora de forma segura', () => {
    expect(formatearFechaCorta('2026-11-30')).toBe('30/11/2026');
    expect(formatearFechaCorta('')).toBe('-');
    expect(formatearFechaCorta('invalida')).toBe('invalida');

    expect(formatearFechaHora('')).toBe('-');
    expect(formatearFechaHora('no-fecha')).toBe('no-fecha');
    expect(formatearFechaHora('2026-11-30T15:30:00.000Z')).toContain('2026');
  });
});
