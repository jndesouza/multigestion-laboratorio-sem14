import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Container,
  FileCode2,
  GitBranch,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { CalidadResumen } from '../domain/types.ts';
import { formatearFechaHora } from '../domain/formatters.ts';
import { api } from '../services/api.ts';

interface CasoPruebaSpec {
  id: string;
  modulo: 'Farmacia' | 'Ropa de Verano' | 'Ferretería' | 'Hamburguesas';
  tipo: 'Caja Negra (Playwright)' | 'Caja Blanca (Vitest)';
  escenario: string;
  entrada: string;
  resultadoEsperado: string;
}

const CASOS_DE_PRUEBA: CasoPruebaSpec[] = [
  // Caja Negra - Farmacia
  {
    id: 'CN-FAR-01',
    modulo: 'Farmacia',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Visualización de alertas iniciales',
    entrada: 'Cargar módulo Farmacia con datos de ejemplo',
    resultadoEsperado: 'Muestra alertas activas de medicamentos vencidos y stock bajo (≤ 10 uds.).',
  },
  {
    id: 'CN-FAR-02',
    modulo: 'Farmacia',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Registro válido de medicamento',
    entrada: 'Código FAR-901, nombre válido, precio 18.50, stock 25, fecha futura',
    resultadoEsperado: 'Guarda el medicamento, aparece en la tabla y persiste tras recargar.',
  },
  {
    id: 'CN-FAR-03',
    modulo: 'Farmacia',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Validación de campos obligatorios e inválidos',
    entrada: 'Enviar formulario vacío o con precio <= 0',
    resultadoEsperado: 'Bloquea envío y muestra mensajes de error en pantalla.',
  },
  {
    id: 'CN-FAR-04',
    modulo: 'Farmacia',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Búsqueda y filtro por estado',
    entrada: 'Escribir término en buscador y seleccionar filtro Stock bajo',
    resultadoEsperado: 'Filtra dinámicamente la tabla mostrando solo coincidencias.',
  },
  {
    id: 'CN-FAR-05',
    modulo: 'Farmacia',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Venta y actualización automática de stock',
    entrada: 'Vender 3 unidades de medicamento vigente',
    resultadoEsperado: 'Registra venta en historial y descuenta 3 unidades del stock en BD.',
  },

  // Caja Negra - Ropa de Verano
  {
    id: 'CN-ROP-01',
    modulo: 'Ropa de Verano',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Filtrado combinado por categoría y talla',
    entrada: 'Seleccionar categoría Camisas y talla M',
    resultadoEsperado: 'Lista únicamente las prendas que cumplen ambas condiciones.',
  },
  {
    id: 'CN-ROP-02',
    modulo: 'Ropa de Verano',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Alta válida de prenda de verano',
    entrada: 'Código VER-902, Guayabera Lino, talla L, color Blanco, S/ 99.00, stock 15',
    resultadoEsperado: 'Se agrega al catálogo con talla y precio en S/ y persiste.',
  },
  {
    id: 'CN-ROP-03',
    modulo: 'Ropa de Verano',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Rechazo de precio inválido o campos vacíos',
    entrada: 'Enviar prenda con precio 0 y nombre vacío',
    resultadoEsperado: 'Muestra alertas de validación sin crear registro.',
  },
  {
    id: 'CN-ROP-04',
    modulo: 'Ropa de Verano',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Edición y eliminación de prenda',
    entrada: 'Editar precio de prenda y eliminar prenda de prueba',
    resultadoEsperado: 'Actualiza el valor en tabla y remueve el ítem tras confirmación.',
  },
  {
    id: 'CN-ROP-05',
    modulo: 'Ropa de Verano',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Registro de venta y control de stock',
    entrada: 'Vender 2 unidades de una prenda con stock disponible',
    resultadoEsperado: 'Descuenta 2 unidades del inventario y registra venta en historial.',
  },

  // Caja Negra - Ferretería
  {
    id: 'CN-FER-01',
    modulo: 'Ferretería',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Cálculo de valorización por artículo y total',
    entrada: 'Cargar inventario valorizado inicial',
    resultadoEsperado: 'Cada fila muestra stock × costo unitario y el KPI muestra la suma total.',
  },
  {
    id: 'CN-FER-02',
    modulo: 'Ferretería',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Registro válido de artículo de ferretería',
    entrada: 'Código FER-903, Amoladora, costo S/ 150.00, stock 4',
    resultadoEsperado: 'Calcula valorización S/ 600.00 e incrementa valor total del inventario.',
  },
  {
    id: 'CN-FER-03',
    modulo: 'Ferretería',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Movimiento de entrada y recálculo de valorización',
    entrada: 'Registrar entrada de 5 unidades con motivo válido',
    resultadoEsperado: 'Aumenta stock, actualiza valorización total y agrega registro en kardex.',
  },
  {
    id: 'CN-FER-04',
    modulo: 'Ferretería',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Límite de salida superior al stock disponible',
    entrada: 'Intentar salida de 9999 unidades',
    resultadoEsperado: 'El servidor rechaza la operación con error de stock insuficiente.',
  },
  {
    id: 'CN-FER-05',
    modulo: 'Ferretería',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Validación de costo unitario negativo o cero',
    entrada: 'Formulario con costoUnitario <= 0',
    resultadoEsperado: 'Muestra error de validación y evita el registro.',
  },

  // Caja Negra - Hamburguesas
  {
    id: 'CN-HAM-01',
    modulo: 'Hamburguesas',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Filtrado de carta por categoría',
    entrada: 'Seleccionar pestaña Bebidas',
    resultadoEsperado: 'Muestra únicamente bebidas disponibles del catálogo.',
  },
  {
    id: 'CN-HAM-02',
    modulo: 'Hamburguesas',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Agregar productos al carrito y cálculo automático',
    entrada: 'Agregar Clásica Parrillera y Limonada',
    resultadoEsperado: 'Calcula automáticamente Subtotal, IGV incluido y Total en S/.',
  },
  {
    id: 'CN-HAM-03',
    modulo: 'Hamburguesas',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Validación de pedido sin cliente o carrito vacío',
    entrada: 'Confirmar pedido sin nombre de cliente',
    resultadoEsperado: 'Muestra notificación de error obligatoria sin crear orden.',
  },
  {
    id: 'CN-HAM-04',
    modulo: 'Hamburguesas',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Registro de pedido válido en estado Pendiente',
    entrada: 'Cliente válido y productos en carrito',
    resultadoEsperado: 'Crea nueva orden ORD-xxx en estado Pendiente y limpia carrito.',
  },
  {
    id: 'CN-HAM-05',
    modulo: 'Hamburguesas',
    tipo: 'Caja Negra (Playwright)',
    escenario: 'Transición completa de estados del pedido',
    entrada: 'Avanzar orden Pendiente → En preparación → Listo → Entregado',
    resultadoEsperado: 'Actualiza estado paso a paso y persiste en historial de ventas.',
  },

  // Caja Blanca - Vitest (resumen de pruebas unitarias)
  {
    id: 'CB-FAR-01..06',
    modulo: 'Farmacia',
    tipo: 'Caja Blanca (Vitest)',
    escenario: 'Ramas de validación, fechas límite, stock umbral 10 y cálculo de venta',
    entrada: 'validarMedicamento, estaVencido, esStockBajo(10 vs 11), calcularVentaFarmacia',
    resultadoEsperado: 'Cobertura de ramas válidas, vencidas, stock insuficiente y decimales.',
  },
  {
    id: 'CB-ROP-01..06',
    modulo: 'Ropa de Verano',
    tipo: 'Caja Blanca (Vitest)',
    escenario: 'Validación de tallas, filtro multicriterio, venta y resumen de catálogo',
    entrada: 'validarPrenda, filtrarPrendas, calcularVentaRopa, calcularResumenInventarioRopa',
    resultadoEsperado: 'Verifica todas las ramas de talla/categoría/color y totales exactos.',
  },
  {
    id: 'CB-FER-01..06',
    modulo: 'Ferretería',
    tipo: 'Caja Blanca (Vitest)',
    escenario: 'Valorización producto, suma total, entrada/salida y rechazo por falta de stock',
    entrada: 'calcularValorizacionProducto, calcularValorTotalInventario, aplicarMovimientoFerreteria',
    resultadoEsperado: 'Asegura redondeo exacto en S/ y bloqueo de salidas mayores al stock.',
  },
  {
    id: 'CB-HAM-01..06',
    modulo: 'Hamburguesas',
    tipo: 'Caja Blanca (Vitest)',
    escenario: 'Inmutabilidad de carrito, IGV, máquina de estados y estadísticas de órdenes',
    entrada: 'agregarItemCarrito, calcularTotalCarrito, puedeTransicionarEstado, calcularEstadisticasPedidos',
    resultadoEsperado: 'Valida transiciones estrictas hacia adelante y exactitud del total.',
  },
];

const PIPELINE_ETAPAS = [
  {
    paso: '01',
    titulo: 'Disparador Git (Push / PR)',
    detalle: 'Ejecución automática en push a main/develop, pull_request o workflow_dispatch manual.',
  },
  {
    paso: '02',
    titulo: 'Instalación Determinista',
    detalle: 'npm ci con caché de dependencias Node 22 en runner Ubuntu.',
  },
  {
    paso: '03',
    titulo: 'Análisis Estático',
    detalle: 'Verificación estricta de tipos TypeScript con npm run lint (tsc --noEmit).',
  },
  {
    paso: '04',
    titulo: 'Pruebas Caja Blanca + Cobertura',
    detalle: 'Vitest + @vitest/coverage-v8 generando reporte JSON, HTML y lcov en coverage/.',
  },
  {
    paso: '05',
    titulo: 'Build de Producción',
    detalle: 'Compilación optimizada de Vite (dist/) lista para contenerización.',
  },
  {
    paso: '06',
    titulo: 'Pruebas Caja Negra (Playwright)',
    detalle: 'Levantamiento del servidor real en puerto 3000 y ejecución E2E sobre Chromium headless.',
  },
  {
    paso: '07',
    titulo: 'Entrega Continua (Artefactos)',
    detalle: 'Publicación de artefactos dist/, coverage/ y reportes de pruebas + flujo manual de producción.',
  },
  {
    paso: '08',
    titulo: 'Despliegue Continuo a Staging (Cloud Run)',
    detalle: 'Despliegue automático de contenedor Docker en Google Cloud Run Staging al aprobar CI en main.',
  },
];

export function CalidadDevOpsView() {
  const [resumen, setResumen] = useState<CalidadResumen | null>(null);
  const [cargando, setCargando] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'negra' | 'blanca'>('todos');
  const [filtroModulo, setFiltroModulo] = useState('todos');

  const cargarResumen = async () => {
    setCargando(true);
    try {
      const data = await api.getCalidadResumen();
      setResumen(data);
    } catch {
      setResumen(null);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarResumen();
  }, []);

  const casosFiltrados = CASOS_DE_PRUEBA.filter((c) => {
    if (filtroTipo === 'negra' && !c.tipo.includes('Negra')) return false;
    if (filtroTipo === 'blanca' && !c.tipo.includes('Blanca')) return false;
    if (filtroModulo !== 'todos' && c.modulo !== filtroModulo) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Calidad de Software y Pipeline DevOps
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Matriz de pruebas de caja negra y caja blanca, cobertura real, arquitectura CI/CD y despliegue en Cloud Run.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void cargarResumen()}
          disabled={cargando}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
          Actualizar Reportes
        </button>
      </div>

      {/* Estado REAL de ejecución en disco */}
      <section aria-label="Estado real de ejecución de pruebas" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Resultados Reales de Ejecución (Lectura desde artefactos locales)
          </h3>
          <span className="text-xs text-slate-500">
            Sin resultados simulados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Vitest */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Pruebas Caja Blanca (Vitest)
              </p>
              {resumen?.vitest.ejecutado ? (
                resumen.vitest.fallidas === 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )
              ) : (
                <Clock className="w-4 h-4 text-slate-400" />
              )}
            </div>
            {resumen?.vitest.ejecutado ? (
              <>
                <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                  {resumen.vitest.aprobadas} / {resumen.vitest.totalPruebas} aprobadas
                </p>
                <p className="text-xs text-slate-500">
                  Fallidas: {resumen.vitest.fallidas} ·{' '}
                  {resumen.vitest.fechaEjecucion
                    ? formatearFechaHora(resumen.vitest.fechaEjecucion)
                    : 'Reciente'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-700">
                  No ejecutado aún en reportes/vitest-report.json
                </p>
                <p className="text-xs font-mono text-slate-500">
                  Ejecuta: npm run test:coverage
                </p>
              </>
            )}
          </div>

          {/* Cobertura V8 */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Cobertura de Código (V8)
              </p>
              {resumen?.coverage.disponible ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <Clock className="w-4 h-4 text-slate-400" />
              )}
            </div>
            {resumen?.coverage.disponible ? (
              <>
                <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                  {resumen.coverage.lineasPct ?? 0}% líneas
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-600">
                  Ramas: {resumen.coverage.ramasPct ?? 0}% · Funciones:{' '}
                  {resumen.coverage.funcionesPct ?? 0}%
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-700">
                  Reporte de cobertura no generado aún
                </p>
                <p className="text-xs font-mono text-slate-500">
                  Archivo: coverage/coverage-summary.json
                </p>
              </>
            )}
          </div>

          {/* Playwright */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Pruebas Caja Negra (Playwright)
              </p>
              {resumen?.playwright.ejecutado ? (
                resumen.playwright.fallidas === 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )
              ) : (
                <Clock className="w-4 h-4 text-slate-400" />
              )}
            </div>
            {resumen?.playwright.ejecutado ? (
              <>
                <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                  {resumen.playwright.aprobadas} / {resumen.playwright.totalPruebas} aprobadas
                </p>
                <p className="text-xs text-slate-500">
                  Fallidas: {resumen.playwright.fallidas} ·{' '}
                  {resumen.playwright.fechaEjecucion
                    ? formatearFechaHora(resumen.playwright.fechaEjecucion)
                    : 'Reciente'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-700">
                  No ejecutado aún en reports/playwright-report.json
                </p>
                <p className="text-xs font-mono text-slate-500">
                  Ejecuta: npm run test:e2e
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Arquitectura del Pipeline CI/CD */}
      <section aria-label="Arquitectura del pipeline CI/CD" className="space-y-4">
        <div className="flex items-center gap-2">
          <GitBranch className="w-5 h-5 text-slate-700" />
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Arquitectura del Pipeline CI/CD (GitHub Actions + Cloud Run)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PIPELINE_ETAPAS.map((etapa) => (
            <div
              key={etapa.paso}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5"
            >
              <p className="font-mono text-xs font-semibold text-slate-500">
                Etapa {etapa.paso}
              </p>
              <h4 className="font-display text-sm font-semibold text-slate-900">
                {etapa.titulo}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {etapa.detalle}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Matriz de Casos de Prueba */}
      <section aria-label="Catálogo de casos de prueba" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Casos de Prueba y Resultados Esperados
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'negra', label: 'Caja Negra' },
                  { id: 'blanca', label: 'Caja Blanca' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFiltroTipo(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filtroTipo === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label htmlFor="filtro-modulo-qa" className="sr-only">
              Filtrar por módulo
            </label>
            <select
              id="filtro-modulo-qa"
              value={filtroModulo}
              onChange={(e) => setFiltroModulo(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="todos">Todos los módulos</option>
              <option value="Farmacia">Farmacia</option>
              <option value="Ropa de Verano">Ropa de Verano</option>
              <option value="Ferretería">Ferretería</option>
              <option value="Hamburguesas">Hamburguesas</option>
            </select>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Módulo</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Escenario / Entrada</th>
                  <th className="py-3 px-4">Resultado Esperado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {casosFiltrados.map((caso) => (
                  <tr key={caso.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {caso.id}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {caso.modulo}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {caso.tipo}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <p className="font-medium text-slate-900">{caso.escenario}</p>
                      <p className="text-slate-500 mt-0.5">{caso.entrada}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {caso.resultadoEsperado}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Documentación técnica de contenedores y Cloud Run */}
      <section aria-label="Documentación técnica de despliegue" className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Container className="w-4 h-4 text-slate-700" />
            <h4 className="font-display text-base font-semibold text-slate-900">
              Contenedor Docker y Cloud Run
            </h4>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            La aplicación utiliza un <span className="font-mono">Dockerfile</span> multietapa basado en Node 22 Alpine, ejecutando como usuario no privilegiado en el puerto <span className="font-mono">3000</span> con sonda de salud <span className="font-mono">/api/health</span> y manifiesto declarativo <span className="font-mono">cloudrun.yaml</span>.
          </p>
          <ul className="text-xs text-slate-700 space-y-1 font-mono bg-slate-50 p-3 rounded-lg border border-slate-200">
            <li>.github/workflows/ci-cd.yml</li>
            <li>Dockerfile &amp; .dockerignore</li>
            <li>cloudrun.yaml (Staging / Producción)</li>
            <li>.env.example (Variables sin secretos)</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-slate-700" />
            <h4 className="font-display text-base font-semibold text-slate-900">
              Comandos de Verificación Local
            </h4>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            La lógica de dominio está desacoplada en <span className="font-mono">src/domain/</span> para garantizar pruebas unitarias deterministas con Vitest y pruebas end-to-end reales con Playwright.
          </p>
          <ul className="text-xs text-slate-700 space-y-1 font-mono bg-slate-50 p-3 rounded-lg border border-slate-200">
            <li>npm run lint &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;# Análisis estático TS</li>
            <li>npm run test:coverage # Caja blanca + cobertura V8</li>
            <li>npm run test:e2e &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;# Caja negra Playwright</li>
            <li>npm run build &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;# Compilación producción</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
