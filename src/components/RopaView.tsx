import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import type { PrendaVerano, TallaRopa, VentaRopa } from '../domain/types.ts';
import {
  calcularResumenInventarioRopa,
  filtrarPrendas,
  TALLAS_VALIDAS,
  validarPrenda,
  type PrendaInput,
} from '../domain/ropa.ts';
import { formatearFechaHora, formatearSoles } from '../domain/formatters.ts';
import { api } from '../services/api.ts';

interface RopaViewProps {
  onNotificar: (tipo: 'exito' | 'error', texto: string) => void;
  onCambioDatos: () => void;
}

const FORM_VACIO: PrendaInput = {
  codigo: '',
  nombre: '',
  categoria: 'Polos',
  talla: 'M',
  color: '',
  precio: 0,
  stock: 0,
};

export function RopaView({ onNotificar, onCambioDatos }: RopaViewProps) {
  const [prendas, setPrendas] = useState<PrendaVerano[]>([]);
  const [ventas, setVentas] = useState<VentaRopa[]>([]);
  const [cargando, setCargando] = useState(true);

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroTalla, setFiltroTalla] = useState('TODAS');

  const [modalFormAbierto, setModalFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<PrendaInput>(FORM_VACIO);
  const [erroresForm, setErroresForm] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const [ventaPrenda, setVentaPrenda] = useState<PrendaVerano | null>(null);
  const [ventaCantidad, setVentaCantidad] = useState('1');
  const [ventaCliente, setVentaCliente] = useState('');
  const [procesandoVenta, setProcesandoVenta] = useState(false);
  const [confirmEliminarId, setConfirmEliminarId] = useState<string | null>(null);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [listaPrendas, listaVentas] = await Promise.all([
        api.getPrendas(),
        api.getVentasRopa(),
      ]);
      setPrendas(listaPrendas);
      setVentas(listaVentas);
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'Error al cargar inventario de ropa.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarDatos();
  }, []);

  const resumen = calcularResumenInventarioRopa(prendas);
  const filtradas = filtrarPrendas(prendas, {
    query: busqueda,
    categoria: filtroCategoria,
    talla: filtroTalla,
  });
  const totalIngresos = ventas.reduce((acc, v) => acc + v.total, 0);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_VACIO);
    setErroresForm({});
    setModalFormAbierto(true);
  };

  const abrirEditar = (p: PrendaVerano) => {
    setEditandoId(p.id);
    setForm({
      codigo: p.codigo,
      nombre: p.nombre,
      categoria: p.categoria,
      talla: p.talla,
      color: p.color,
      precio: p.precio,
      stock: p.stock,
    });
    setErroresForm({});
    setModalFormAbierto(true);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: PrendaInput = {
      ...form,
      precio: Number(form.precio),
      stock: Number(form.stock),
    };
    const val = validarPrenda(payload);
    if (!val.valid) {
      setErroresForm(val.errors);
      onNotificar('error', 'Revisa los campos obligatorios de la prenda.');
      return;
    }

    setGuardando(true);
    try {
      if (editandoId) {
        const actualizada = await api.updatePrenda(editandoId, payload);
        setPrendas((prev) =>
          prev.map((p) => (p.id === editandoId ? actualizada : p))
        );
        onNotificar('exito', `Prenda "${actualizada.nombre}" actualizada.`);
      } else {
        const creada = await api.createPrenda(payload);
        setPrendas((prev) => [creada, ...prev]);
        onNotificar('exito', `Prenda "${creada.nombre}" registrada.`);
      }
      setModalFormAbierto(false);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo guardar la prenda.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (p: PrendaVerano) => {
    try {
      await api.deletePrenda(p.id);
      setPrendas((prev) => prev.filter((item) => item.id !== p.id));
      setConfirmEliminarId(null);
      onNotificar('exito', `Prenda "${p.nombre}" eliminada.`);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar la prenda.'
      );
    }
  };

  const handleRegistrarVenta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ventaPrenda) return;
    const cantidadNum = Number(ventaCantidad);
    if (!Number.isInteger(cantidadNum) || cantidadNum <= 0) {
      onNotificar('error', 'Ingresa una cantidad entera positiva.');
      return;
    }

    setProcesandoVenta(true);
    try {
      const resp = await api.registrarVentaRopa({
        prendaId: ventaPrenda.id,
        cantidad: cantidadNum,
        cliente: ventaCliente.trim() || 'Cliente Tienda',
      });
      setPrendas((prev) =>
        prev.map((p) => (p.id === resp.prenda.id ? resp.prenda : p))
      );
      setVentas((prev) => [resp.venta, ...prev]);
      onNotificar(
        'exito',
        `Venta de "${resp.prenda.nombre}" por ${formatearSoles(resp.venta.total)} registrada.`
      );
      setVentaPrenda(null);
      setVentaCantidad('1');
      setVentaCliente('');
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'Error al registrar la venta.'
      );
    } finally {
      setProcesandoVenta(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Artículos de Ropa de Verano
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Catálogo estacional con gestión de tallas, colores, filtros y control de inventario.
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nueva Prenda
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Modelos en Catálogo</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {resumen.totalPrendas}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Unidades en Stock</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {resumen.totalUnidades}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Valor Comercial Stock</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {formatearSoles(resumen.valorCatalogo)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Ingresos por Ventas</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {formatearSoles(totalIngresos)}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="relative md:col-span-6">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="buscar-ropa" className="sr-only">
            Buscar prenda
          </label>
          <input
            id="buscar-ropa"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por código, prenda o color..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="filtro-categoria-ropa" className="sr-only">
            Filtrar por categoría
          </label>
          <select
            id="filtro-categoria-ropa"
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="todas">Todas las categorías</option>
            {resumen.categoriasUnicas.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="filtro-talla-ropa" className="sr-only">
            Filtrar por talla
          </label>
          <select
            id="filtro-talla-ropa"
            value={filtroTalla}
            onChange={(e) => setFiltroTalla(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="TODAS">Todas las tallas</option>
            {TALLAS_VALIDAS.map((t) => (
              <option key={t} value={t}>
                Talla {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de prendas */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Prenda</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4">Talla</th>
                <th className="py-3 px-4">Color</th>
                <th className="py-3 px-4 text-right">Precio</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Cargando prendas...
                  </td>
                </tr>
              ) : filtradas.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No hay prendas que coincidan con el filtro seleccionado.
                  </td>
                </tr>
              ) : (
                filtradas.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {p.codigo}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {p.nombre}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{p.categoria}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800">
                      {p.talla}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{p.color}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatearSoles(p.precio)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                        p.stock <= 5 ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {p.stock} uds.
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setVentaPrenda(p);
                            setVentaCantidad('1');
                            setVentaCliente('');
                          }}
                          disabled={p.stock <= 0}
                          aria-label={`Vender ${p.nombre}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-40"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Vender
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirEditar(p)}
                          aria-label={`Editar ${p.nombre}`}
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {confirmEliminarId === p.id ? (
                          <button
                            type="button"
                            onClick={() => handleEliminar(p)}
                            aria-label={`Confirmar eliminar ${p.nombre}`}
                            className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmEliminarId(p.id)}
                            aria-label={`Eliminar ${p.nombre}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historial de ventas */}
      <section aria-label="Historial de ventas de ropa" className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Historial de Ventas de Temporada
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Fecha</th>
                  <th className="py-2.5 px-4">Prenda</th>
                  <th className="py-2.5 px-4">Talla / Color</th>
                  <th className="py-2.5 px-4">Cliente</th>
                  <th className="py-2.5 px-4 text-right">Cant.</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {ventas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No hay ventas registradas todavía.
                    </td>
                  </tr>
                ) : (
                  ventas.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {formatearFechaHora(v.fecha)}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {v.nombrePrenda}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {v.talla} · {v.color}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{v.cliente}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {v.cantidad}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatearSoles(v.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Modal Crear / Editar Prenda */}
      {modalFormAbierto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-ropa-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-ropa-titulo" className="font-display text-lg font-semibold text-slate-900">
                {editandoId ? 'Editar Prenda' : 'Registrar Prenda de Verano'}
              </h3>
              <button
                type="button"
                onClick={() => setModalFormAbierto(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar formulario de prenda"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardar} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ropa-codigo" className="block text-xs font-medium text-slate-700 mb-1">
                    Código *
                  </label>
                  <input
                    id="ropa-codigo"
                    type="text"
                    value={form.codigo}
                    onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                    placeholder="Ej. VER-210"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.codigo && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.codigo}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ropa-categoria" className="block text-xs font-medium text-slate-700 mb-1">
                    Categoría *
                  </label>
                  <input
                    id="ropa-categoria"
                    type="text"
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    placeholder="Ej. Camisas, Shorts, Vestidos"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.categoria && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.categoria}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="ropa-nombre" className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre de la Prenda *
                </label>
                <input
                  id="ropa-nombre"
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Guayabera Lino Costero"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {erroresForm.nombre && (
                  <p className="text-xs text-red-600 mt-1">{erroresForm.nombre}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ropa-talla" className="block text-xs font-medium text-slate-700 mb-1">
                    Talla *
                  </label>
                  <select
                    id="ropa-talla"
                    value={form.talla}
                    onChange={(e) =>
                      setForm({ ...form, talla: e.target.value as TallaRopa })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {TALLAS_VALIDAS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {erroresForm.talla && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.talla}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ropa-color" className="block text-xs font-medium text-slate-700 mb-1">
                    Color *
                  </label>
                  <input
                    id="ropa-color"
                    type="text"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="Ej. Blanco Hielo"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.color && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.color}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ropa-precio" className="block text-xs font-medium text-slate-700 mb-1">
                    Precio (S/) *
                  </label>
                  <input
                    id="ropa-precio"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.precio || ''}
                    onChange={(e) =>
                      setForm({ ...form, precio: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.precio && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.precio}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ropa-stock" className="block text-xs font-medium text-slate-700 mb-1">
                    Cantidad en Stock *
                  </label>
                  <input
                    id="ropa-stock"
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
                  {guardando ? 'Guardando...' : 'Guardar Prenda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Venta Prenda */}
      {ventaPrenda && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-venta-ropa-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-venta-ropa-titulo" className="font-display text-lg font-semibold text-slate-900">
                Registrar Venta de Prenda
              </h3>
              <button
                type="button"
                onClick={() => setVentaPrenda(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar ventana de venta"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-1">
              <p className="font-medium text-slate-900">
                {ventaPrenda.nombre} ({ventaPrenda.talla})
              </p>
              <p className="text-xs text-slate-600 tabular-nums">
                {ventaPrenda.color} · {formatearSoles(ventaPrenda.precio)} · Disponible: {ventaPrenda.stock} uds.
              </p>
            </div>

            <form onSubmit={handleRegistrarVenta} className="space-y-4">
              <div>
                <label htmlFor="venta-ropa-cliente" className="block text-xs font-medium text-slate-700 mb-1">
                  Cliente
                </label>
                <input
                  id="venta-ropa-cliente"
                  type="text"
                  value={ventaCliente}
                  onChange={(e) => setVentaCliente(e.target.value)}
                  placeholder="Nombre del cliente (opcional)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="venta-ropa-cantidad" className="block text-xs font-medium text-slate-700 mb-1">
                  Cantidad *
                </label>
                <input
                  id="venta-ropa-cantidad"
                  type="number"
                  min="1"
                  max={ventaPrenda.stock}
                  step="1"
                  value={ventaCantidad}
                  onChange={(e) => setVentaCantidad(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-between py-2 border-t border-slate-100 text-sm">
                <span className="text-slate-600">Total a cobrar:</span>
                <span className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {formatearSoles(ventaPrenda.precio * (Number(ventaCantidad) || 0))}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVentaPrenda(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={procesandoVenta}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                >
                  {procesandoVenta ? 'Procesando...' : 'Confirmar Venta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
