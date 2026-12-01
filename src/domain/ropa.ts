import type { PrendaVerano, TallaRopa } from './types.ts';
import { redondearMoneda } from './formatters.ts';
import type { ValidationResult } from './farmacia.ts';

export const TALLAS_VALIDAS: readonly TallaRopa[] = ['XS', 'S', 'M', 'L', 'XL'];

export interface PrendaInput {
  codigo: string;
  nombre: string;
  categoria: string;
  talla: TallaRopa;
  color: string;
  precio: number;
  stock: number;
}

export function validarPrenda(input: PrendaInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.codigo || input.codigo.trim().length < 2) {
    errors.codigo = 'El código debe tener al menos 2 caracteres.';
  }
  if (!input.nombre || input.nombre.trim().length < 2) {
    errors.nombre = 'El nombre de la prenda es obligatorio.';
  }
  if (!input.categoria || input.categoria.trim().length < 2) {
    errors.categoria = 'La categoría es obligatoria.';
  }
  if (!TALLAS_VALIDAS.includes(input.talla)) {
    errors.talla = 'Selecciona una talla válida (XS, S, M, L, XL).';
  }
  if (!input.color || input.color.trim().length < 2) {
    errors.color = 'El color es obligatorio.';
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

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface FiltrosRopa {
  query?: string;
  categoria?: string;
  talla?: string;
  color?: string;
}

export function filtrarPrendas(prendas: PrendaVerano[], filtros: FiltrosRopa): PrendaVerano[] {
  const q = (filtros.query ?? '').trim().toLowerCase();
  const cat = (filtros.categoria ?? 'todas').trim().toLowerCase();
  const talla = (filtros.talla ?? 'todas').trim().toUpperCase();
  const color = (filtros.color ?? 'todos').trim().toLowerCase();

  return prendas.filter((p) => {
    const coincideTexto =
      q.length === 0 ||
      p.codigo.toLowerCase().includes(q) ||
      p.nombre.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q) ||
      p.color.toLowerCase().includes(q);
    if (!coincideTexto) return false;

    if (cat !== 'todas' && cat !== '' && p.categoria.toLowerCase() !== cat) {
      return false;
    }
    if (talla !== 'TODAS' && talla !== '' && p.talla.toUpperCase() !== talla) {
      return false;
    }
    if (color !== 'todos' && color !== '' && p.color.toLowerCase() !== color) {
      return false;
    }
    return true;
  });
}

export function calcularVentaRopa(
  prenda: PrendaVerano,
  cantidad: number
): { ok: true; total: number; nuevoStock: number } | { ok: false; error: string } {
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return { ok: false, error: 'La cantidad debe ser un entero positivo.' };
  }
  if (cantidad > prenda.stock) {
    return {
      ok: false,
      error: `Stock insuficiente para "${prenda.nombre}". Disponible: ${prenda.stock}.`,
    };
  }
  return {
    ok: true,
    total: redondearMoneda(prenda.precio * cantidad),
    nuevoStock: prenda.stock - cantidad,
  };
}

export function calcularResumenInventarioRopa(prendas: PrendaVerano[]) {
  const totalPrendas = prendas.length;
  const totalUnidades = prendas.reduce((acc, p) => acc + p.stock, 0);
  const valorCatalogo = redondearMoneda(
    prendas.reduce((acc, p) => acc + p.precio * p.stock, 0)
  );
  const categoriasUnicas = Array.from(new Set(prendas.map((p) => p.categoria))).sort();
  return { totalPrendas, totalUnidades, valorCatalogo, categoriasUnicas };
}
