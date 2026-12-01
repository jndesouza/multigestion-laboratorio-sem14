import type { ArticuloFerreteria, TipoMovimientoFerreteria } from './types.ts';
import { redondearMoneda } from './formatters.ts';
import type { ValidationResult } from './farmacia.ts';

export interface ArticuloFerreteriaInput {
  codigo: string;
  descripcion: string;
  categoria: string;
  proveedor: string;
  costoUnitario: number;
  stock: number;
}

export function validarArticuloFerreteria(input: ArticuloFerreteriaInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.codigo || input.codigo.trim().length < 2) {
    errors.codigo = 'El código debe tener al menos 2 caracteres.';
  }
  if (!input.descripcion || input.descripcion.trim().length < 3) {
    errors.descripcion = 'La descripción es obligatoria (mínimo 3 caracteres).';
  }
  if (!input.categoria || input.categoria.trim().length < 2) {
    errors.categoria = 'La categoría es obligatoria.';
  }
  if (!input.proveedor || input.proveedor.trim().length < 2) {
    errors.proveedor = 'El proveedor es obligatorio.';
  }
  if (
    typeof input.costoUnitario !== 'number' ||
    !Number.isFinite(input.costoUnitario) ||
    input.costoUnitario <= 0
  ) {
    errors.costoUnitario = 'El costo unitario debe ser mayor a S/ 0.00.';
  }
  if (
    typeof input.stock !== 'number' ||
    !Number.isInteger(input.stock) ||
    input.stock < 0
  ) {
    errors.stock = 'El stock inicial debe ser un entero mayor o igual a 0.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calcularValorizacionProducto(stock: number, costoUnitario: number): number {
  if (stock < 0 || costoUnitario < 0 || !Number.isFinite(stock) || !Number.isFinite(costoUnitario)) {
    return 0;
  }
  return redondearMoneda(stock * costoUnitario);
}

export function calcularValorTotalInventario(articulos: ArticuloFerreteria[]): number {
  const suma = articulos.reduce(
    (acc, item) => acc + calcularValorizacionProducto(item.stock, item.costoUnitario),
    0
  );
  return redondearMoneda(suma);
}

export function aplicarMovimientoFerreteria(
  articulo: ArticuloFerreteria,
  tipo: TipoMovimientoFerreteria,
  cantidad: number,
  motivo: string
):
  | {
      ok: true;
      stockAnterior: number;
      stockNuevo: number;
      valorMovimiento: number;
      nuevaValorizacionProducto: number;
    }
  | { ok: false; error: string } {
  if (tipo !== 'entrada' && tipo !== 'salida') {
    return { ok: false, error: 'El tipo de movimiento debe ser entrada o salida.' };
  }
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return { ok: false, error: 'La cantidad del movimiento debe ser un entero mayor a 0.' };
  }
  if (!motivo || motivo.trim().length < 3) {
    return { ok: false, error: 'Ingresa un motivo descriptivo (mínimo 3 caracteres).' };
  }

  const stockAnterior = articulo.stock;
  if (tipo === 'salida' && cantidad > stockAnterior) {
    return {
      ok: false,
      error: `Stock insuficiente para salida de "${articulo.descripcion}". Stock actual: ${stockAnterior}.`,
    };
  }

  const stockNuevo = tipo === 'entrada' ? stockAnterior + cantidad : stockAnterior - cantidad;
  const valorMovimiento = calcularValorizacionProducto(cantidad, articulo.costoUnitario);
  const nuevaValorizacionProducto = calcularValorizacionProducto(
    stockNuevo,
    articulo.costoUnitario
  );

  return {
    ok: true,
    stockAnterior,
    stockNuevo,
    valorMovimiento,
    nuevaValorizacionProducto,
  };
}

export function filtrarArticulosFerreteria(
  articulos: ArticuloFerreteria[],
  query: string,
  categoria: string = 'todas'
): ArticuloFerreteria[] {
  const q = query.trim().toLowerCase();
  const cat = categoria.trim().toLowerCase();

  return articulos.filter((item) => {
    const coincideTexto =
      q.length === 0 ||
      item.codigo.toLowerCase().includes(q) ||
      item.descripcion.toLowerCase().includes(q) ||
      item.proveedor.toLowerCase().includes(q) ||
      item.categoria.toLowerCase().includes(q);
    if (!coincideTexto) return false;

    if (cat !== 'todas' && cat !== '' && item.categoria.toLowerCase() !== cat) {
      return false;
    }
    return true;
  });
}
