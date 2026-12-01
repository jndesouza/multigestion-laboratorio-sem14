export function redondearMoneda(valor: number): number {
  if (!Number.isFinite(valor)) {
    return 0;
  }
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function formatearSoles(monto: number): string {
  const seguro = redondearMoneda(monto);
  return `S/ ${seguro.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatearFechaCorta(iso: string): string {
  if (!iso) return '-';
  const soloFecha = iso.slice(0, 10);
  const partes = soloFecha.split('-');
  if (partes.length !== 3) return iso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function formatearFechaHora(iso: string): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
