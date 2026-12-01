import {
  ArrowRight,
  AlertTriangle,
  Pill,
  Sun,
  Wrench,
  UtensilsCrossed,
  ShieldCheck,
} from 'lucide-react';
import type { DashboardResumen, ModuloId } from '../domain/types.ts';
import { formatearSoles } from '../domain/formatters.ts';

interface DashboardViewProps {
  resumen: DashboardResumen | null;
  cargando: boolean;
  onIrModulo: (modulo: ModuloId) => void;
}

export function DashboardView({
  resumen,
  cargando,
  onIrModulo,
}: DashboardViewProps) {
  if (cargando || !resumen) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const totalAlertasFarmacia =
    resumen.farmacia.alertasStockBajo + resumen.farmacia.alertasVencidos;

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Panel Central de Operaciones
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Control unificado de inventarios, ventas, pedidos y aseguramiento de calidad en tiempo real.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onIrModulo('calidad')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <ShieldCheck className="w-4 h-4" />
          Ver Calidad y DevOps
        </button>
      </div>

      {/* KPIs principales */}
      <section aria-label="Indicadores generales">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Ingresos por Ventas Totales
            </p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-2">
              {formatearSoles(resumen.ingresosConsolidados)}
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Farmacia · Ropa de Verano · Hamburguesería
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Valorización Ferretería
            </p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-2">
              {formatearSoles(resumen.ferreteria.valorTotalInventario)}
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              {resumen.ferreteria.totalArticulos} artículos · {resumen.ferreteria.unidadesStock} uds. en stock
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Alertas de Farmacia
            </p>
            <p
              className={`font-mono tabular-nums text-2xl font-semibold mt-2 ${
                totalAlertasFarmacia > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {totalAlertasFarmacia}
            </p>
            <p className="text-xs text-slate-600 mt-2 tabular-nums">
              {resumen.farmacia.alertasVencidos} vencidos · {resumen.farmacia.alertasStockBajo} stock bajo
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Pedidos de Hamburguesas
            </p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-2">
              {resumen.hamburguesas.pedidosActivos} activos
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              {resumen.hamburguesas.pedidosEntregados} entregados · {resumen.hamburguesas.productosDisponibles} en carta
            </p>
          </div>
        </div>
      </section>

      {/* Acceso a los 4 módulos */}
      <section aria-label="Módulos del sistema" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Módulos Operativos
          </h3>
          <span className="text-xs text-slate-500">4 sistemas integrados</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Módulo 1: Farmacia */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Módulo 01</p>
                  <h4 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                    Sistema de Gestión de Farmacias
                  </h4>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <Pill className="w-5 h-5" />
                </div>
              </div>
              <p className="text-sm text-slate-600">
                Control de medicamentos por código, laboratorio y fecha de vencimiento con alertas automáticas y registro de ventas.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Catálogo</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.farmacia.totalMedicamentos} ítems
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Ventas</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {formatearSoles(resumen.farmacia.ingresosVentas)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Estado</p>
                  <p className="text-sm font-medium text-amber-700 inline-flex items-center gap-1">
                    {totalAlertasFarmacia > 0 ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {totalAlertasFarmacia} alertas
                      </>
                    ) : (
                      <span className="text-emerald-700">Normal</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onIrModulo('farmacia')}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <span>Abrir módulo de Farmacia</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>

          {/* Módulo 2: Ropa de Verano */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Módulo 02</p>
                  <h4 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                    Artículos de Ropa de Verano
                  </h4>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <Sun className="w-5 h-5" />
                </div>
              </div>
              <p className="text-sm text-slate-600">
                Catálogo estacional con filtros por categoría, talla y color, control de stock y registro rápido de ventas.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Prendas</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.ropa.totalPrendas} modelos
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Stock</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.ropa.unidadesStock} uds.
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Ingresos</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {formatearSoles(resumen.ropa.ingresosVentas)}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onIrModulo('ropa')}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <span>Abrir módulo de Ropa de Verano</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>

          {/* Módulo 3: Ferretería */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Módulo 03</p>
                  <h4 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                    Inventario Valorizado de Ferretería
                  </h4>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
              </div>
              <p className="text-sm text-slate-600">
                Cálculo automático de valorización (stock × costo unitario), registro de entradas/salidas y kardex de movimientos.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Artículos</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.ferreteria.totalArticulos} SKUs
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Valor Total</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {formatearSoles(resumen.ferreteria.valorTotalInventario)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Movimientos</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.ferreteria.totalMovimientos} reg.
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onIrModulo('ferreteria')}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <span>Abrir módulo de Ferretería</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>

          {/* Módulo 4: Hamburguesas */}
          <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Módulo 04</p>
                  <h4 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                    Pedidos de Venta de Hamburguesas
                  </h4>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
              </div>
              <p className="text-sm text-slate-600">
                Catálogo de hamburguesas, bebidas y complementos con carrito de compras y seguimiento de estados en cocina.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">En Cola</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.hamburguesas.pedidosActivos} pedidos
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Entregados</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {resumen.hamburguesas.pedidosEntregados}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Ingresos</p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {formatearSoles(resumen.hamburguesas.ingresosTotales)}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onIrModulo('hamburguesas')}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <span>Abrir módulo de Hamburguesas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        </div>
      </section>
    </div>
  );
}
