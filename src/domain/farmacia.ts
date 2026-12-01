import type { Medicamento } from './types.ts';
import { redondearMoneda } from './formatters.ts';

export const STOCK_BAJO_UMBRAL = 10;
export const DIAS_POR_VENCER_UMBRAL = 30;

export interface MedicamentoInput {
  codigo: string;
  nombre: string;
  categoria: string;
  laboratorio: string;
  precio: number;
  stock: number;
  fechaVencimiento: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validarMedicamento(input: MedicamentoInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.codigo || input.codigo.trim().length < 2) {
    errors.codigo = 'El código debe tener al menos 2 caracteres.';
  }
  if (!input.nombre || input.nombre.trim().length < 2) {
    errors.nombre = 'El nombre del medicamento es obligatorio.';
  }
  if (!input.categoria || input.categoria.trim().length < 2) {
    errors.categoria = 'La categoría es obligatoria.';
  }
  if (!input.laboratorio || input.laboratorio.trim().length < 2) {
    errors.laboratorio = 'El laboratorio es obligatorio.';
  }
  if (typeof input.precio !== 'number' || !Number.isFinite(input.precio) || input.precio <= 0) {
    errors.precio = 'El precio debe ser mayor a S/ 0.00.';
  }
  if (
    typeof input.stock !== 'number' ||
    !Number.isInteger(input.stock) ||
    input.stock < 0
  ) {
    errors.stock = 'El stock debe ser un número entero mayor o igual a 0.';
  }
  if (!input.fechaVencimiento || !/^\d{4}-\d{2}-\d{2}$/.test(input.fechaVencimiento)) {
    errors.fechaVencimiento = 'La fecha de vencimiento debe tener formato AAAA-MM-DD.';
  } else {
    const parsed = new Date(`${input.fechaVencimiento}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      errors.fechaVencimiento = 'La fecha de vencimiento no es válida.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function fechaHoyISO(referencia: Date = new Date()): string {
  const year = referencia.getFullYear();
  const month = String(referencia.getMonth() + 1).padStart(2, '0');
  const day = String(referencia.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diasParaVencer(
  fechaVencimiento: string,
  fechaReferencia: string = fechaHoyISO()
): number {
  const target = new Date(`${fechaVencimiento.slice(0, 10)}T00:00:00Z`).getTime();
  const ref = new Date(`${fechaReferencia.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(target) || Number.isNaN(ref)) {
    return 0;
  }
  return Math.floor((target - ref) / (1000 * 60 * 60 * 24));
}

export function estaVencido(
  fechaVencimiento: string,
  fechaReferencia: string = fechaHoyISO()
): boolean {
  return diasParaVencer(fechaVencimiento, fechaReferencia) < 0;
}

export function estaPorVencer(
  fechaVencimiento: string,
  fechaReferencia: string = fechaHoyISO(),
  umbralDias: number = DIAS_POR_VENCER_UMBRAL
): boolean {
  const dias = diasParaVencer(fechaVencimiento, fechaReferencia);
  return dias >= 0 && dias <= umbralDias;
}

export function esStockBajo(stock: number, umbral: number = STOCK_BAJO_UMBRAL): boolean {
  return stock >= 0 && stock <= umbral;
}

export function obtenerAlertasFarmacia(
  medicamentos: Medicamento[],
  fechaReferencia: string = fechaHoyISO()
) {
  const vencidos = medicamentos.filter((m) => estaVencido(m.fechaVencimiento, fechaReferencia));
  const porVencer = medicamentos.filter((m) =>
    estaPorVencer(m.fechaVencimiento, fechaReferencia)
  );
  const stockBajo = medicamentos.filter((m) => esStockBajo(m.stock));
  return { vencidos, porVencer, stockBajo };
}

export function calcularVentaFarmacia(
  medicamento: Medicamento,
  cantidad: number,
  fechaReferencia: string = fechaHoyISO()
): { ok: true; total: number; nuevoStock: number } | { ok: false; error: string } {
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return { ok: false, error: 'La cantidad debe ser un entero positivo.' };
  }
  if (estaVencido(medicamento.fechaVencimiento, fechaReferencia)) {
    return {
      ok: false,
      error: `No se puede vender "${medicamento.nombre}" porque está vencido.`,
    };
  }
  if (cantidad > medicamento.stock) {
    return {
      ok: false,
      error: `Stock insuficiente para "${medicamento.nombre}". Disponible: ${medicamento.stock}.`,
    };
  }
  const total = redondearMoneda(medicamento.precio * cantidad);
  const nuevoStock = medicamento.stock - cantidad;
  return { ok: true, total, nuevoStock };
}

export type FiltroEstadoFarmacia = 'todos' | 'stock_bajo' | 'vencidos' | 'vigentes';

export function filtrarMedicamentos(
  medicamentos: Medicamento[],
  query: string,
  filtroEstado: FiltroEstadoFarmacia = 'todos',
  fechaReferencia: string = fechaHoyISO()
): Medicamento[] {
  const q = query.trim().toLowerCase();
  return medicamentos.filter((m) => {
    const coincideTexto =
      q.length === 0 ||
      m.codigo.toLowerCase().includes(q) ||
      m.nombre.toLowerCase().includes(q) ||
      m.categoria.toLowerCase().includes(q) ||
      m.laboratorio.toLowerCase().includes(q);

    if (!coincideTexto) return false;

    if (filtroEstado === 'stock_bajo') {
      return esStockBajo(m.stock);
    }
    if (filtroEstado === 'vencidos') {
      return estaVencido(m.fechaVencimiento, fechaReferencia);
    }
    if (filtroEstado === 'vigentes') {
      return !estaVencido(m.fechaVencimiento, fechaReferencia);
    }
    return true;
  });
}
