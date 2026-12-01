import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ArticuloFerreteria,
  MovimientoFerreteria,
  TipoMovimientoFerreteria,
} from '../domain/types.ts';
import {
  calcularValorizacionProducto,
  calcularValorTotalInventario,
  filtrarArticulosFerreteria,
  validarArticuloFerreteria,
  type ArticuloFerreteriaInput,
} from '../domain/ferreteria.ts';
import { formatearFechaHora, formatearSoles } from '../domain/formatters.ts';
import { api } from '../services/api.ts';

interface FerreteriaViewProps {
  onNotificar: (tipo: 'exito' | 'error', texto: string) => void;
  onCambioDatos: () => void;
}

const FORM_VACIO: ArticuloFerreteriaInput = {
  codigo: '',
  descripcion: '',
  categoria: '',
  proveedor: '',
  costoUnitario: 0,
  stock: 0,
};

export function FerreteriaView({
  onNotificar,
  onCambioDatos,
}: FerreteriaViewProps) {
  const [articulos, setArticulos] = useState<ArticuloFerreteria[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoFerreteria[]>([]);
  const [cargando, setCargando] = useState(true);

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');

  const [modalFormAbierto, setModalFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<ArticuloFerreteriaInput>(FORM_VACIO);
  const [erroresForm, setErroresForm] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const [movArticulo, setMovArticulo] = useState<ArticuloFerreteria | null>(null);
  const [movTipo, setMovTipo] = useState<TipoMovimientoFerreteria>('entrada');
  const [movCantidad, setMovCantidad] = useState('1');
  const [movMotivo, setMovMotivo] = useState('');
  const [procesandoMov, setProcesandoMov] = useState(false);
  const [confirmEliminarId, setConfirmEliminarId] = useState<string | null>(null);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [arts, movs] = await Promise.all([
        api.getArticulosFerreteria(),
        api.getMovimientosFerreteria(),
      ]);
      setArticulos(arts);
      setMovimientos(movs);
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'Error al cargar inventario de ferretería.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarDatos();
  }, []);

  const categorias = Array.from(new Set(articulos.map((a) => a.categoria))).sort();
  const filtrados = filtrarArticulosFerreteria(articulos, busqueda, filtroCategoria);
  const valorTotal = calcularValorTotalInventario(articulos);
  const unidadesTotales = articulos.reduce((acc, a) => acc + a.stock, 0);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_VACIO);
    setErroresForm({});
    setModalFormAbierto(true);
  };

  const abrirEditar = (art: ArticuloFerreteria) => {
    setEditandoId(art.id);
    setForm({
      codigo: art.codigo,
      descripcion: art.descripcion,
      categoria: art.categoria,
      proveedor: art.proveedor,
      costoUnitario: art.costoUnitario,
      stock: art.stock,
    });
    setErroresForm({});
    setModalFormAbierto(true);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: ArticuloFerreteriaInput = {
      ...form,
      costoUnitario: Number(form.costoUnitario),
      stock: Number(form.stock),
    };
    const val = validarArticuloFerreteria(payload);
    if (!val.valid) {
      setErroresForm(val.errors);
      onNotificar('error', 'Completa correctamente los campos del artículo.');
      return;
    }

    setGuardando(true);
    try {
      if (editandoId) {
        const actualizado = await api.updateArticuloFerreteria(editandoId, payload);
        setArticulos((prev) =>
          prev.map((a) => (a.id === editandoId ? actualizado : a))
        );
        onNotificar('exito', `Artículo "${actualizado.descripcion}" actualizado.`);
      } else {
        const creado = await api.createArticuloFerreteria(payload);
        setArticulos((prev) => [creado, ...prev]);
        const movs = await api.getMovimientosFerreteria();
        setMovimientos(movs);
        onNotificar('exito', `Artículo "${creado.descripcion}" registrado.`);
      }
      setModalFormAbierto(false);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo guardar el artículo.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (art: ArticuloFerreteria) => {
    try {
      await api.deleteArticuloFerreteria(art.id);
      setArticulos((prev) => prev.filter((a) => a.id !== art.id));
      setConfirmEliminarId(null);
      onNotificar('exito', `Artículo "${art.descripcion}" eliminado.`);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar el artículo.'
      );
    }
  };

  const handleMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movArticulo) return;
    const cantidadNum = Number(movCantidad);
    if (!Number.isInteger(cantidadNum) || cantidadNum <= 0) {
      onNotificar('error', 'La cantidad debe ser un entero positivo.');
      return;
    }
    if (movMotivo.trim().length < 3) {
      onNotificar('error', 'Ingresa un motivo de al menos 3 caracteres.');
      return;
    }

    setProcesandoMov(true);
    try {
      const resp = await api.registrarMovimientoFerreteria({
        articuloId: movArticulo.id,
        tipo: movTipo,
        cantidad: cantidadNum,
        motivo: movMotivo.trim(),
      });
      setArticulos((prev) =>
        prev.map((a) => (a.id === resp.articulo.id ? resp.articulo : a))
      );
      setMovimientos((prev) => [resp.movimiento, ...prev]);
      onNotificar(
        'exito',
        `${movTipo === 'entrada' ? 'Entrada' : 'Salida'} registrada. Nuevo stock: ${resp.articulo.stock} uds.`
      );
      setMovArticulo(null);
      setMovCantidad('1');
      setMovMotivo('');
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo registrar el movimiento.'
      );
    } finally {
      setProcesandoMov(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Inventario Valorizado de Ferretería
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Control de artículos, costos unitarios, entradas/salidas y valorización automática en Soles.
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nuevo Artículo
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Valor Total del Inventario</p>
          <p
            data-testid="ferreteria-valor-total"
            className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1"
          >
            {formatearSoles(valorTotal)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Artículos Registrados</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {articulos.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Unidades Totales</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {unidadesTotales}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Movimientos Kardex</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {movimientos.length}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="relative md:col-span-8">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="buscar-ferreteria" className="sr-only">
            Buscar artículo de ferretería
          </label>
          <input
            id="buscar-ferreteria"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por código, descripción o proveedor..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div className="md:col-span-4">
          <label htmlFor="filtro-categoria-ferreteria" className="sr-only">
            Filtrar por categoría
          </label>
          <select
            id="filtro-categoria-ferreteria"
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="todas">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla principal valorizada */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Descripción</th>
                <th className="py-3 px-4">Categoría / Proveedor</th>
                <th className="py-3 px-4 text-right">Costo Unit.</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4 text-right">Valorización</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Cargando inventario...
                  </td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No se encontraron artículos de ferretería.
                  </td>
                </tr>
              ) : (
                filtrados.map((art) => {
                  const valorizacion = calcularValorizacionProducto(
                    art.stock,
                    art.costoUnitario
                  );
                  return (
                    <tr key={art.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {art.codigo}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {art.descripcion}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <span>{art.categoria}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{art.proveedor}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatearSoles(art.costoUnitario)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {art.stock} uds.
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatearSoles(valorizacion)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setMovArticulo(art);
                              setMovTipo('entrada');
                              setMovCantidad('1');
                              setMovMotivo('');
                            }}
                            aria-label={`Registrar movimiento ${art.descripcion}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                          >
                            Movimiento
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEditar(art)}
                            aria-label={`Editar ${art.descripcion}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {confirmEliminarId === art.id ? (
                            <button
                              type="button"
                              onClick={() => handleEliminar(art)}
                              aria-label={`Confirmar eliminar ${art.descripcion}`}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmEliminarId(art.id)}
                              aria-label={`Eliminar ${art.descripcion}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historial de Movimientos */}
      <section aria-label="Historial de movimientos de ferretería" className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Historial de Entradas y Salidas
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Fecha</th>
                  <th className="py-2.5 px-4">Tipo</th>
                  <th className="py-2.5 px-4">Artículo</th>
                  <th className="py-2.5 px-4">Motivo</th>
                  <th className="py-2.5 px-4 text-right">Cant.</th>
                  <th className="py-2.5 px-4 text-right">Stock Ant. / Nuevo</th>
                  <th className="py-2.5 px-4 text-right">Valor Mov.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {movimientos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      No hay movimientos registrados.
                    </td>
                  </tr>
                ) : (
                  movimientos.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {formatearFechaHora(m.fecha)}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium whitespace-nowrap">
                        {m.tipo === 'entrada' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            Entrada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            Salida
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {m.descripcionArticulo}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 text-xs">
                        {m.motivo}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {m.cantidad}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                        {m.stockAnterior} → {m.stockNuevo}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatearSoles(m.valorMovimiento)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Modal Crear / Editar Artículo */}
      {modalFormAbierto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-fer-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-fer-titulo" className="font-display text-lg font-semibold text-slate-900">
                {editandoId ? 'Editar Artículo' : 'Nuevo Artículo de Ferretería'}
              </h3>
              <button
                type="button"
                onClick={() => setModalFormAbierto(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar formulario de artículo"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardar} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fer-codigo" className="block text-xs font-medium text-slate-700 mb-1">
                    Código *
                  </label>
                  <input
                    id="fer-codigo"
                    type="text"
                    value={form.codigo}
                    onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                    placeholder="Ej. FER-310"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.codigo && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.codigo}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="fer-categoria" className="block text-xs font-medium text-slate-700 mb-1">
                    Categoría *
                  </label>
                  <input
                    id="fer-categoria"
                    type="text"
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    placeholder="Ej. Construcción"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.categoria && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.categoria}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="fer-descripcion" className="block text-xs font-medium text-slate-700 mb-1">
                  Descripción *
                </label>
                <input
                  id="fer-descripcion"
                  type="text"
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  placeholder="Ej. Amoladora Angular 850W"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {erroresForm.descripcion && (
                  <p className="text-xs text-red-600 mt-1">{erroresForm.descripcion}</p>
                )}
              </div>

              <div>
                <label htmlFor="fer-proveedor" className="block text-xs font-medium text-slate-700 mb-1">
                  Proveedor *
                </label>
                <input
                  id="fer-proveedor"
                  type="text"
                  value={form.proveedor}
                  onChange={(e) => setForm({ ...form, proveedor: e.target.value })}
                  placeholder="Ej. Makita Perú S.A."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {erroresForm.proveedor && (
                  <p className="text-xs text-red-600 mt-1">{erroresForm.proveedor}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fer-costo" className="block text-xs font-medium text-slate-700 mb-1">
                    Costo Unitario (S/) *
                  </label>
                  <input
                    id="fer-costo"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.costoUnitario || ''}
                    onChange={(e) =>
                      setForm({ ...form, costoUnitario: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.costoUnitario && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.costoUnitario}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="fer-stock" className="block text-xs font-medium text-slate-700 mb-1">
                    Stock *
                  </label>
                  <input
                    id="fer-stock"
                    type="number"
                    step="1"
                    min="0"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.stock && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.stock}</p>
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-sm">
                <span className="text-slate-600">Valorización estimada:</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatearSoles(
                    calcularValorizacionProducto(
                      Number(form.stock) || 0,
                      Number(form.costoUnitario) || 0
                    )
                  )}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalFormAbierto(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                >
                  {guardando ? 'Guardando...' : 'Guardar Artículo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registrar Movimiento */}
      {movArticulo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-mov-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-mov-titulo" className="font-display text-lg font-semibold text-slate-900">
                Registrar Entrada o Salida
              </h3>
              <button
                type="button"
                onClick={() => setMovArticulo(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar ventana de movimiento"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-1">
              <p className="font-medium text-slate-900">{movArticulo.descripcion}</p>
              <p className="text-xs text-slate-600 tabular-nums">
                Stock actual: {movArticulo.stock} uds. · Costo unitario: {formatearSoles(movArticulo.costoUnitario)}
              </p>
            </div>

            <form onSubmit={handleMovimiento} className="space-y-4">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tipo de Movimiento *
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMovTipo('entrada')}
                    className={`py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                      movTipo === 'entrada'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Entrada (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovTipo('salida')}
                    className={`py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                      movTipo === 'salida'
                        ? 'bg-amber-50 border-amber-600 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Salida (-)
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="mov-cantidad" className="block text-xs font-medium text-slate-700 mb-1">
                  Cantidad *
                </label>
                <input
                  id="mov-cantidad"
                  type="number"
                  min="1"
                  step="1"
                  value={movCantidad}
                  onChange={(e) => setMovCantidad(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="mov-motivo" className="block text-xs font-medium text-slate-700 mb-1">
                  Motivo / Referencia *
                </label>
                <input
                  id="mov-motivo"
                  type="text"
                  value={movMotivo}
                  onChange={(e) => setMovMotivo(e.target.value)}
                  placeholder="Ej. Compra factura F001-245 o Despacho obra"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMovArticulo(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={procesandoMov}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                >
                  {procesandoMov ? 'Registrando...' : 'Confirmar Movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
