import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { DataStore, leerResumenCalidadReal } from './server/store.ts';
import {
  calcularVentaFarmacia,
  validarMedicamento,
} from './src/domain/farmacia.ts';
import { calcularVentaRopa, validarPrenda } from './src/domain/ropa.ts';
import {
  aplicarMovimientoFerreteria,
  validarArticuloFerreteria,
} from './src/domain/ferreteria.ts';
import {
  calcularTotalCarrito,
  puedeTransicionarEstado,
  validarPedido,
  validarProductoMenu,
} from './src/domain/hamburguesas.ts';
import type {
  EstadoPedido,
  ItemCarrito,
  TipoMovimientoFerreteria,
} from './src/domain/types.ts';

function generarId(prefijo: string): string {
  return `${prefijo}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function createApp(dataFilePath?: string) {
  const app = express();
  const store = new DataStore(dataFilePath);

  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      servicio: 'MultiGestión – Laboratorio Semana 14',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/dashboard', (_req: Request, res: Response) => {
    res.json(store.getDashboardResumen());
  });

  app.post('/api/reset-demo', async (_req: Request, res: Response) => {
    const state = await store.resetDemo();
    res.json({ message: 'Datos de demostración restaurados correctamente.', state });
  });

  // ============================================================================
  // MÓDULO 1: FARMACIA
  // ============================================================================
  app.get('/api/farmacia/medicamentos', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().medicamentos);
  });

  app.post('/api/farmacia/medicamentos', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const input = {
      codigo: String(body.codigo ?? '').trim(),
      nombre: String(body.nombre ?? '').trim(),
      categoria: String(body.categoria ?? '').trim(),
      laboratorio: String(body.laboratorio ?? '').trim(),
      precio: Number(body.precio),
      stock: Number(body.stock),
      fechaVencimiento: String(body.fechaVencimiento ?? '').trim(),
    };
    const validacion = validarMedicamento(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }

    const existeCodigo = store
      .getSnapshot()
      .medicamentos.some((m) => m.codigo.toLowerCase() === input.codigo.toLowerCase());
    if (existeCodigo) {
      res.status(409).json({ error: `Ya existe un medicamento con el código ${input.codigo}.` });
      return;
    }

    const nuevo = await store.mutate((draft) => {
      const item = { id: generarId('med'), ...input };
      draft.medicamentos.unshift(item);
      return item;
    });
    res.status(201).json(nuevo);
  });

  app.put('/api/farmacia/medicamentos/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const input = {
      codigo: String(body.codigo ?? '').trim(),
      nombre: String(body.nombre ?? '').trim(),
      categoria: String(body.categoria ?? '').trim(),
      laboratorio: String(body.laboratorio ?? '').trim(),
      precio: Number(body.precio),
      stock: Number(body.stock),
      fechaVencimiento: String(body.fechaVencimiento ?? '').trim(),
    };
    const validacion = validarMedicamento(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }

    const actualizado = await store.mutate((draft) => {
      const idx = draft.medicamentos.findIndex((m) => m.id === id);
      if (idx === -1) return null;
      const duplicado = draft.medicamentos.some(
        (m) => m.id !== id && m.codigo.toLowerCase() === input.codigo.toLowerCase()
      );
      if (duplicado) return 'DUPLICATE' as const;
      draft.medicamentos[idx] = { id, ...input };
      return draft.medicamentos[idx];
    });

    if (actualizado === null) {
      res.status(404).json({ error: 'Medicamento no encontrado.' });
      return;
    }
    if (actualizado === 'DUPLICATE') {
      res.status(409).json({ error: `Ya existe otro medicamento con el código ${input.codigo}.` });
      return;
    }
    res.json(actualizado);
  });

  app.delete('/api/farmacia/medicamentos/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const eliminado = await store.mutate((draft) => {
      const idx = draft.medicamentos.findIndex((m) => m.id === id);
      if (idx === -1) return false;
      draft.medicamentos.splice(idx, 1);
      return true;
    });
    if (!eliminado) {
      res.status(404).json({ error: 'Medicamento no encontrado.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/farmacia/ventas', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().ventasFarmacia);
  });

  app.post('/api/farmacia/ventas', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const medicamentoId = String(body.medicamentoId ?? '').trim();
    const cantidad = Number(body.cantidad);
    const cliente = String(body.cliente ?? '').trim() || 'Cliente Mostrador';

    const resultado = await store.mutate((draft) => {
      const med = draft.medicamentos.find((m) => m.id === medicamentoId);
      if (!med) {
        return { status: 404 as const, error: 'Medicamento no encontrado.' };
      }
      const calculo = calcularVentaFarmacia(med, cantidad);
      if (!calculo.ok) {
        return { status: 400 as const, error: calculo.error };
      }
      med.stock = calculo.nuevoStock;
      const venta = {
        id: generarId('vfar'),
        medicamentoId: med.id,
        codigoMedicamento: med.codigo,
        nombreMedicamento: med.nombre,
        cantidad,
        precioUnitario: med.precio,
        total: calculo.total,
        cliente,
        fecha: new Date().toISOString(),
      };
      draft.ventasFarmacia.unshift(venta);
      return { status: 201 as const, venta, medicamento: med };
    });

    if ('error' in resultado) {
      res.status(resultado.status).json({ error: resultado.error });
      return;
    }
    res.status(201).json(resultado);
  });

  // ============================================================================
  // MÓDULO 2: ROPA DE VERANO
  // ============================================================================
  app.get('/api/ropa/prendas', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().prendas);
  });

  app.post('/api/ropa/prendas', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const input = {
      codigo: String(body.codigo ?? '').trim(),
      nombre: String(body.nombre ?? '').trim(),
      categoria: String(body.categoria ?? '').trim(),
      talla: String(body.talla ?? '').trim() as 'XS' | 'S' | 'M' | 'L' | 'XL',
      color: String(body.color ?? '').trim(),
      precio: Number(body.precio),
      stock: Number(body.stock),
    };
    const validacion = validarPrenda(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }
    const duplicado = store
      .getSnapshot()
      .prendas.some((p) => p.codigo.toLowerCase() === input.codigo.toLowerCase());
    if (duplicado) {
      res.status(409).json({ error: `Ya existe una prenda con el código ${input.codigo}.` });
      return;
    }
    const nueva = await store.mutate((draft) => {
      const item = { id: generarId('rop'), ...input };
      draft.prendas.unshift(item);
      return item;
    });
    res.status(201).json(nueva);
  });

  app.put('/api/ropa/prendas/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const input = {
      codigo: String(body.codigo ?? '').trim(),
      nombre: String(body.nombre ?? '').trim(),
      categoria: String(body.categoria ?? '').trim(),
      talla: String(body.talla ?? '').trim() as 'XS' | 'S' | 'M' | 'L' | 'XL',
      color: String(body.color ?? '').trim(),
      precio: Number(body.precio),
      stock: Number(body.stock),
    };
    const validacion = validarPrenda(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }
    const actualizada = await store.mutate((draft) => {
      const idx = draft.prendas.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const duplicado = draft.prendas.some(
        (p) => p.id !== id && p.codigo.toLowerCase() === input.codigo.toLowerCase()
      );
      if (duplicado) return 'DUPLICATE' as const;
      draft.prendas[idx] = { id, ...input };
      return draft.prendas[idx];
    });
    if (actualizada === null) {
      res.status(404).json({ error: 'Prenda no encontrada.' });
      return;
    }
    if (actualizada === 'DUPLICATE') {
      res.status(409).json({ error: `Ya existe otra prenda con el código ${input.codigo}.` });
      return;
    }
    res.json(actualizada);
  });

  app.delete('/api/ropa/prendas/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const eliminada = await store.mutate((draft) => {
      const idx = draft.prendas.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      draft.prendas.splice(idx, 1);
      return true;
    });
    if (!eliminada) {
      res.status(404).json({ error: 'Prenda no encontrada.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/ropa/ventas', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().ventasRopa);
  });

  app.post('/api/ropa/ventas', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const prendaId = String(body.prendaId ?? '').trim();
    const cantidad = Number(body.cantidad);
    const cliente = String(body.cliente ?? '').trim() || 'Cliente Tienda';

    const resultado = await store.mutate((draft) => {
      const prenda = draft.prendas.find((p) => p.id === prendaId);
      if (!prenda) {
        return { status: 404 as const, error: 'Prenda no encontrada.' };
      }
      const calculo = calcularVentaRopa(prenda, cantidad);
      if (!calculo.ok) {
        return { status: 400 as const, error: calculo.error };
      }
      prenda.stock = calculo.nuevoStock;
      const venta = {
        id: generarId('vrop'),
        prendaId: prenda.id,
        nombrePrenda: prenda.nombre,
        talla: prenda.talla,
        color: prenda.color,
        cantidad,
        precioUnitario: prenda.precio,
        total: calculo.total,
        cliente,
        fecha: new Date().toISOString(),
      };
      draft.ventasRopa.unshift(venta);
      return { status: 201 as const, venta, prenda };
    });

    if ('error' in resultado) {
      res.status(resultado.status).json({ error: resultado.error });
      return;
    }
    res.status(201).json(resultado);
  });

  // ============================================================================
  // MÓDULO 3: FERRETERÍA VALORIZADA
  // ============================================================================
  app.get('/api/ferreteria/articulos', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().articulosFerreteria);
  });

  app.post('/api/ferreteria/articulos', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const input = {
      codigo: String(body.codigo ?? '').trim(),
      descripcion: String(body.descripcion ?? '').trim(),
      categoria: String(body.categoria ?? '').trim(),
      proveedor: String(body.proveedor ?? '').trim(),
      costoUnitario: Number(body.costoUnitario),
      stock: Number(body.stock),
    };
    const validacion = validarArticuloFerreteria(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }
    const duplicado = store
      .getSnapshot()
      .articulosFerreteria.some((a) => a.codigo.toLowerCase() === input.codigo.toLowerCase());
    if (duplicado) {
      res.status(409).json({ error: `Ya existe un artículo con el código ${input.codigo}.` });
      return;
    }
    const nuevo = await store.mutate((draft) => {
      const item = { id: generarId('fer'), ...input };
      draft.articulosFerreteria.unshift(item);
      if (item.stock > 0) {
        draft.movimientosFerreteria.unshift({
          id: generarId('mov'),
          articuloId: item.id,
          codigoArticulo: item.codigo,
          descripcionArticulo: item.descripcion,
          tipo: 'entrada',
          cantidad: item.stock,
          costoUnitario: item.costoUnitario,
          valorMovimiento: Math.round((item.stock * item.costoUnitario + Number.EPSILON) * 100) / 100,
          stockAnterior: 0,
          stockNuevo: item.stock,
          motivo: 'Stock inicial de registro',
          fecha: new Date().toISOString(),
        });
      }
      return item;
    });
    res.status(201).json(nuevo);
  });

  app.put('/api/ferreteria/articulos/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const input = {
      codigo: String(body.codigo ?? '').trim(),
      descripcion: String(body.descripcion ?? '').trim(),
      categoria: String(body.categoria ?? '').trim(),
      proveedor: String(body.proveedor ?? '').trim(),
      costoUnitario: Number(body.costoUnitario),
      stock: Number(body.stock),
    };
    const validacion = validarArticuloFerreteria(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }
    const actualizado = await store.mutate((draft) => {
      const idx = draft.articulosFerreteria.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const duplicado = draft.articulosFerreteria.some(
        (a) => a.id !== id && a.codigo.toLowerCase() === input.codigo.toLowerCase()
      );
      if (duplicado) return 'DUPLICATE' as const;
      draft.articulosFerreteria[idx] = { id, ...input };
      return draft.articulosFerreteria[idx];
    });
    if (actualizado === null) {
      res.status(404).json({ error: 'Artículo no encontrado.' });
      return;
    }
    if (actualizado === 'DUPLICATE') {
      res.status(409).json({ error: `Ya existe otro artículo con el código ${input.codigo}.` });
      return;
    }
    res.json(actualizado);
  });

  app.delete('/api/ferreteria/articulos/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const eliminado = await store.mutate((draft) => {
      const idx = draft.articulosFerreteria.findIndex((a) => a.id === id);
      if (idx === -1) return false;
      draft.articulosFerreteria.splice(idx, 1);
      return true;
    });
    if (!eliminado) {
      res.status(404).json({ error: 'Artículo no encontrado.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/ferreteria/movimientos', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().movimientosFerreteria);
  });

  app.post('/api/ferreteria/movimientos', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const articuloId = String(body.articuloId ?? '').trim();
    const tipo = String(body.tipo ?? '').trim() as TipoMovimientoFerreteria;
    const cantidad = Number(body.cantidad);
    const motivo = String(body.motivo ?? '').trim();

    const resultado = await store.mutate((draft) => {
      const art = draft.articulosFerreteria.find((a) => a.id === articuloId);
      if (!art) {
        return { status: 404 as const, error: 'Artículo de ferretería no encontrado.' };
      }
      const calculo = aplicarMovimientoFerreteria(art, tipo, cantidad, motivo);
      if (!calculo.ok) {
        return { status: 400 as const, error: calculo.error };
      }
      art.stock = calculo.stockNuevo;
      const movimiento = {
        id: generarId('mov'),
        articuloId: art.id,
        codigoArticulo: art.codigo,
        descripcionArticulo: art.descripcion,
        tipo,
        cantidad,
        costoUnitario: art.costoUnitario,
        valorMovimiento: calculo.valorMovimiento,
        stockAnterior: calculo.stockAnterior,
        stockNuevo: calculo.stockNuevo,
        motivo,
        fecha: new Date().toISOString(),
      };
      draft.movimientosFerreteria.unshift(movimiento);
      return { status: 201 as const, movimiento, articulo: art };
    });

    if ('error' in resultado) {
      res.status(resultado.status).json({ error: resultado.error });
      return;
    }
    res.status(201).json(resultado);
  });

  // ============================================================================
  // MÓDULO 4: HAMBURGUESAS
  // ============================================================================
  app.get('/api/hamburguesas/menu', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().menuHamburguesas);
  });

  app.post('/api/hamburguesas/menu', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const input = {
      nombre: String(body.nombre ?? '').trim(),
      categoria: String(body.categoria ?? '').trim() as 'hamburguesa' | 'bebida' | 'complemento',
      descripcion: String(body.descripcion ?? '').trim(),
      precio: Number(body.precio),
      disponible: body.disponible !== false,
    };
    const validacion = validarProductoMenu(input);
    if (!validacion.valid) {
      res.status(400).json({ error: 'Datos inválidos', details: validacion.errors });
      return;
    }
    const nuevo = await store.mutate((draft) => {
      const item = { id: generarId('ham'), ...input };
      draft.menuHamburguesas.push(item);
      return item;
    });
    res.status(201).json(nuevo);
  });

  app.get('/api/hamburguesas/pedidos', (_req: Request, res: Response) => {
    res.json(store.getSnapshot().pedidosHamburguesas);
  });

  app.post('/api/hamburguesas/pedidos', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const cliente = String(body.cliente ?? '').trim();
    const notas = String(body.notas ?? '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    const resultado = await store.mutate((draft) => {
      const itemsNormalizados: ItemCarrito[] = [];
      for (const rawItem of rawItems) {
        const productoId = String(rawItem?.productoId ?? '').trim();
        const cantidad = Number(rawItem?.cantidad);
        const prod = draft.menuHamburguesas.find((m) => m.id === productoId);
        if (!prod || !prod.disponible || !Number.isInteger(cantidad) || cantidad <= 0) {
          return {
            status: 400 as const,
            error: `Producto o cantidad inválida en el carrito (${productoId}).`,
          };
        }
        itemsNormalizados.push({
          productoId: prod.id,
          nombre: prod.nombre,
          categoria: prod.categoria,
          precioUnitario: prod.precio,
          cantidad,
        });
      }

      const validacion = validarPedido(cliente, itemsNormalizados);
      if (!validacion.valid) {
        return {
          status: 400 as const,
          error: Object.values(validacion.errors)[0] ?? 'Pedido inválido.',
        };
      }

      const totales = calcularTotalCarrito(itemsNormalizados);
      const numeroSecuencia = String(draft.pedidosHamburguesas.length + 1).padStart(3, '0');
      const pedido = {
        id: generarId('ped'),
        numeroOrden: `ORD-${numeroSecuencia}`,
        cliente,
        ...(notas ? { notas } : {}),
        items: itemsNormalizados,
        subtotal: totales.subtotal,
        igv: totales.igv,
        total: totales.total,
        estado: 'pendiente' as const,
        fecha: new Date().toISOString(),
      };
      draft.pedidosHamburguesas.unshift(pedido);
      return { status: 201 as const, pedido };
    });

    if ('error' in resultado) {
      res.status(resultado.status).json({ error: resultado.error });
      return;
    }
    res.status(201).json(resultado.pedido);
  });

  app.patch('/api/hamburguesas/pedidos/:id/estado', async (req: Request, res: Response) => {
    const { id } = req.params;
    const nuevoEstado = String(req.body?.estado ?? '').trim() as EstadoPedido;

    const resultado = await store.mutate((draft) => {
      const pedido = draft.pedidosHamburguesas.find((p) => p.id === id);
      if (!pedido) {
        return { status: 404 as const, error: 'Pedido no encontrado.' };
      }
      if (!puedeTransicionarEstado(pedido.estado, nuevoEstado)) {
        return {
          status: 400 as const,
          error: `Transición no permitida de "${pedido.estado}" a "${nuevoEstado}".`,
        };
      }
      pedido.estado = nuevoEstado;
      return { status: 200 as const, pedido };
    });

    if ('error' in resultado) {
      res.status(resultado.status).json({ error: resultado.error });
      return;
    }
    res.json(resultado.pedido);
  });

  // ============================================================================
  // CALIDAD Y DEVOPS (Lee reportes reales en disco sin fabricar resultados)
  // ============================================================================
  app.get('/api/calidad/resumen', (_req: Request, res: Response) => {
    res.json(leerResumenCalidadReal());
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Ruta API no encontrada.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isMainModule) {
  const port = Number(process.env.PORT) || 3000;
  createApp()
    .then((app) => {
      app.listen(port, '0.0.0.0', () => {
        console.log(`MultiGestión escuchando en http://0.0.0.0:${port}`);
      });
    })
    .catch((err) => {
      console.error('Error al iniciar el servidor:', err);
      process.exit(1);
    });
}
