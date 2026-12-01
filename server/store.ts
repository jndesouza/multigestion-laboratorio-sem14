import fs from 'node:fs';
import path from 'node:path';
import type { CalidadResumen, DashboardResumen, DatabaseSchema } from '../src/domain/types.ts';
import { obtenerAlertasFarmacia } from '../src/domain/farmacia.ts';
import { calcularValorTotalInventario } from '../src/domain/ferreteria.ts';
import { calcularEstadisticasPedidos } from '../src/domain/hamburguesas.ts';
import { redondearMoneda } from '../src/domain/formatters.ts';
import { crearDatosIniciales } from './seedData.ts';

export class DataStore {
  private readonly filePath: string;
  private state: DatabaseSchema;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath?: string) {
    const resolved =
      filePath ??
      process.env.DATA_FILE ??
      path.resolve(process.cwd(), 'data', 'multigestion-db.json');
    this.filePath = resolved;
    this.state = this.loadOrSeed();
  }

  private loadOrSeed(): DatabaseSchema {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        const seed = crearDatosIniciales();
        return {
          medicamentos: Array.isArray(parsed.medicamentos) ? parsed.medicamentos : seed.medicamentos,
          ventasFarmacia: Array.isArray(parsed.ventasFarmacia)
            ? parsed.ventasFarmacia
            : seed.ventasFarmacia,
          prendas: Array.isArray(parsed.prendas) ? parsed.prendas : seed.prendas,
          ventasRopa: Array.isArray(parsed.ventasRopa) ? parsed.ventasRopa : seed.ventasRopa,
          articulosFerreteria: Array.isArray(parsed.articulosFerreteria)
            ? parsed.articulosFerreteria
            : seed.articulosFerreteria,
          movimientosFerreteria: Array.isArray(parsed.movimientosFerreteria)
            ? parsed.movimientosFerreteria
            : seed.movimientosFerreteria,
          menuHamburguesas: Array.isArray(parsed.menuHamburguesas)
            ? parsed.menuHamburguesas
            : seed.menuHamburguesas,
          pedidosHamburguesas: Array.isArray(parsed.pedidosHamburguesas)
            ? parsed.pedidosHamburguesas
            : seed.pedidosHamburguesas,
        };
      } catch {
        const fresh = crearDatosIniciales();
        this.persistSync(fresh);
        return fresh;
      }
    }
    const fresh = crearDatosIniciales();
    this.persistSync(fresh);
    return fresh;
  }

  private persistSync(data: DatabaseSchema): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.filePath);
  }

  public getSnapshot(): DatabaseSchema {
    return this.state;
  }

  public async mutate<T>(fn: (draft: DatabaseSchema) => T): Promise<T> {
    const run = this.writeQueue.then(() => {
      const result = fn(this.state);
      this.persistSync(this.state);
      return result;
    });
    this.writeQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  public async resetDemo(): Promise<DatabaseSchema> {
    return this.mutate(() => {
      this.state = crearDatosIniciales();
      return this.state;
    });
  }

  public getDashboardResumen(): DashboardResumen {
    const { medicamentos, ventasFarmacia, prendas, ventasRopa, articulosFerreteria, movimientosFerreteria, menuHamburguesas, pedidosHamburguesas } =
      this.state;

    const alertas = obtenerAlertasFarmacia(medicamentos);
    const ingresosFarmacia = redondearMoneda(
      ventasFarmacia.reduce((acc, v) => acc + v.total, 0)
    );
    const ingresosRopa = redondearMoneda(ventasRopa.reduce((acc, v) => acc + v.total, 0));
    const valorInventarioFerreteria = calcularValorTotalInventario(articulosFerreteria);
    const statsPedidos = calcularEstadisticasPedidos(pedidosHamburguesas);

    return {
      farmacia: {
        totalMedicamentos: medicamentos.length,
        unidadesStock: medicamentos.reduce((acc, m) => acc + m.stock, 0),
        alertasStockBajo: alertas.stockBajo.length,
        alertasVencidos: alertas.vencidos.length,
        ingresosVentas: ingresosFarmacia,
        totalVentas: ventasFarmacia.length,
      },
      ropa: {
        totalPrendas: prendas.length,
        unidadesStock: prendas.reduce((acc, p) => acc + p.stock, 0),
        ingresosVentas: ingresosRopa,
        totalVentas: ventasRopa.length,
      },
      ferreteria: {
        totalArticulos: articulosFerreteria.length,
        unidadesStock: articulosFerreteria.reduce((acc, a) => acc + a.stock, 0),
        valorTotalInventario: valorInventarioFerreteria,
        totalMovimientos: movimientosFerreteria.length,
      },
      hamburguesas: {
        productosDisponibles: menuHamburguesas.filter((m) => m.disponible).length,
        pedidosActivos:
          statsPedidos.pendientes + statsPedidos.enPreparacion + statsPedidos.listos,
        pedidosEntregados: statsPedidos.entregados,
        ingresosTotales: statsPedidos.ingresosTotales,
      },
      ingresosConsolidados: redondearMoneda(
        ingresosFarmacia + ingresosRopa + statsPedidos.ingresosTotales
      ),
    };
  }
}

export function leerResumenCalidadReal(): CalidadResumen {
  const cwd = process.cwd();
  const vitestPath = path.resolve(cwd, 'reports', 'vitest-report.json');
  const coveragePath = path.resolve(cwd, 'coverage', 'coverage-summary.json');
  const playwrightPath = path.resolve(cwd, 'reports', 'playwright-report.json');

  const resumen: CalidadResumen = {
    vitest: {
      ejecutado: false,
      totalPruebas: 0,
      aprobadas: 0,
      fallidas: 0,
      fechaEjecucion: null,
    },
    coverage: {
      disponible: false,
      lineasPct: null,
      ramasPct: null,
      funcionesPct: null,
      sentenciasPct: null,
    },
    playwright: {
      ejecutado: false,
      totalPruebas: 0,
      aprobadas: 0,
      fallidas: 0,
      fechaEjecucion: null,
    },
  };

  if (fs.existsSync(vitestPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(vitestPath, 'utf-8')) as {
        numTotalTests?: number;
        numPassedTests?: number;
        numFailedTests?: number;
        startTime?: number;
      };
      if (typeof raw.numTotalTests === 'number') {
        resumen.vitest = {
          ejecutado: true,
          totalPruebas: raw.numTotalTests,
          aprobadas: raw.numPassedTests ?? 0,
          fallidas: raw.numFailedTests ?? 0,
          fechaEjecucion: raw.startTime ? new Date(raw.startTime).toISOString() : null,
        };
      }
    } catch {
      // Ignore malformed report
    }
  }

  if (fs.existsSync(coveragePath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(coveragePath, 'utf-8')) as {
        total?: {
          lines?: { pct?: number };
          branches?: { pct?: number };
          functions?: { pct?: number };
          statements?: { pct?: number };
        };
      };
      if (raw.total) {
        resumen.coverage = {
          disponible: true,
          lineasPct: raw.total.lines?.pct ?? null,
          ramasPct: raw.total.branches?.pct ?? null,
          funcionesPct: raw.total.functions?.pct ?? null,
          sentenciasPct: raw.total.statements?.pct ?? null,
        };
      }
    } catch {
      // Ignore malformed coverage summary
    }
  }

  if (fs.existsSync(playwrightPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(playwrightPath, 'utf-8')) as {
        stats?: {
          startTime?: string;
          expected?: number;
          unexpected?: number;
          flaky?: number;
        };
      };
      if (raw.stats && typeof raw.stats.expected === 'number') {
        const expected = raw.stats.expected ?? 0;
        const unexpected = raw.stats.unexpected ?? 0;
        const flaky = raw.stats.flaky ?? 0;
        resumen.playwright = {
          ejecutado: true,
          totalPruebas: expected + unexpected + flaky,
          aprobadas: expected + flaky,
          fallidas: unexpected,
          fechaEjecucion: raw.stats.startTime ?? null,
        };
      }
    } catch {
      // Ignore malformed playwright report
    }
  }

  return resumen;
}
