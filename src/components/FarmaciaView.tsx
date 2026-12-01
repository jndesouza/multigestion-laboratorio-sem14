import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { Medicamento, VentaFarmacia } from '../domain/types.ts';
import {
  esStockBajo,
  estaPorVencer,
  estaVencido,
  filtrarMedicamentos,
  obtenerAlertasFarmacia,
  validarMedicamento,
  type FiltroEstadoFarmacia,
  type MedicamentoInput,
} from '../domain/farmacia.ts';
import {
  formatearFechaCorta,
  formatearFechaHora,
  formatearSoles,
} from '../domain/formatters.ts';
import { api } from '../services/api.ts';

interface FarmaciaViewProps {
  onNotificar: (tipo: 'exito' | 'error', texto: string) => void;
  onCambioDatos: () => void;
}

const FORM_VACIO: MedicamentoInput = {
  codigo: '',
  nombre: '',
  categoria: '',
  laboratorio: '',
  precio: 0,
  stock: 0,
  fechaVencimiento: '',
};

export function FarmaciaView({ onNotificar, onCambioDatos }: FarmaciaViewProps) {
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [ventas, setVentas] = useState<VentaFarmacia[]>([]);
  const [cargando, setCargando] = useState(true);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstadoFarmacia>('todos');

  const [modalFormAbierto, setModalFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<MedicamentoInput>(FORM_VACIO);
  const [erroresForm, setErroresForm] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const [ventaMed, setVentaMed] = useState<Medicamento | null>(null);
  const [ventaCantidad, setVentaCantidad] = useState<string>('1');
  const [ventaCliente, setVentaCliente] = useState<string>('');
  const [procesandoVenta, setProcesandoVenta] = useState(false);
  const [confirmEliminarId, setConfirmEliminarId] = useState<string | null>(null);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [meds, vtas] = await Promise.all([
        api.getMedicamentos(),
        api.getVentasFarmacia(),
      ]);
      setMedicamentos(meds);
      setVentas(vtas);
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'Error al cargar datos de farmacia.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarDatos();
  }, []);

  const alertas = obtenerAlertasFarmacia(medicamentos);
  const filtrados = filtrarMedicamentos(medicamentos, busqueda, filtroEstado);
  const totalVentasMonto = ventas.reduce((acc, v) => acc + v.total, 0);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_VACIO);
    setErroresForm({});
    setModalFormAbierto(true);
  };

  const abrirEditar = (med: Medicamento) => {
    setEditandoId(med.id);
    setForm({
      codigo: med.codigo,
      nombre: med.nombre,
      categoria: med.categoria,
      laboratorio: med.laboratorio,
      precio: med.precio,
      stock: med.stock,
      fechaVencimiento: med.fechaVencimiento,
    });
    setErroresForm({});
    setModalFormAbierto(true);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: MedicamentoInput = {
      ...form,
      precio: Number(form.precio),
      stock: Number(form.stock),
    };
    const val = validarMedicamento(payload);
    if (!val.valid) {
      setErroresForm(val.errors);
      onNotificar('error', 'Revisa los campos obligatorios del formulario.');
      return;
    }

    setGuardando(true);
    try {
      if (editandoId) {
        const actualizado = await api.updateMedicamento(editandoId, payload);
        setMedicamentos((prev) =>
          prev.map((m) => (m.id === editandoId ? actualizado : m))
        );
        onNotificar('exito', `Medicamento "${actualizado.nombre}" actualizado.`);
      } else {
        const creado = await api.createMedicamento(payload);
        setMedicamentos((prev) => [creado, ...prev]);
        onNotificar('exito', `Medicamento "${creado.nombre}" registrado.`);
      }
      setModalFormAbierto(false);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo guardar el medicamento.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (med: Medicamento) => {
    try {
      await api.deleteMedicamento(med.id);
      setMedicamentos((prev) => prev.filter((m) => m.id !== med.id));
      setConfirmEliminarId(null);
      onNotificar('exito', `Medicamento "${med.nombre}" eliminado.`);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar el medicamento.'
      );
    }
  };

  const handleRegistrarVenta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ventaMed) return;
    const cantidadNum = Number(ventaCantidad);
    if (!Number.isInteger(cantidadNum) || cantidadNum <= 0) {
      onNotificar('error', 'Ingresa una cantidad entera positiva para la venta.');
      return;
    }
    setProcesandoVenta(true);
    try {
      const resp = await api.registrarVentaFarmacia({
        medicamentoId: ventaMed.id,
        cantidad: cantidadNum,
        cliente: ventaCliente.trim() || 'Cliente Mostrador',
      });
      setMedicamentos((prev) =>
        prev.map((m) => (m.id === resp.medicamento.id ? resp.medicamento : m))
      );
      setVentas((prev) => [resp.venta, ...prev]);
      onNotificar(
        'exito',
        `Venta registrada por ${formatearSoles(resp.venta.total)}. Stock actualizado a ${resp.medicamento.stock}.`
      );
      setVentaMed(null);
      setVentaCantidad('1');
      setVentaCliente('');
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo registrar la venta.'
      );
    } finally {
      setProcesandoVenta(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado y acción principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Gestión de Farmacias
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Control de inventario farmacéutico, alertas de vencimiento y despacho de ventas.
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nuevo Medicamento
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Medicamentos Registrados</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {medicamentos.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Alertas Stock Bajo (≤ 10)</p>
          <p
            data-testid="farmacia-kpi-stock-bajo"
            className={`font-mono tabular-nums text-2xl font-semibold mt-1 ${
              alertas.stockBajo.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {alertas.stockBajo.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Medicamentos Vencidos</p>
          <p
            data-testid="farmacia-kpi-vencidos"
            className={`font-mono tabular-nums text-2xl font-semibold mt-1 ${
              alertas.vencidos.length > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {alertas.vencidos.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Ingresos por Ventas</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {formatearSoles(totalVentasMonto)}
          </p>
        </div>
      </div>

      {/* Alertas activas */}
      {(alertas.vencidos.length > 0 || alertas.stockBajo.length > 0) && (
        <section
          aria-label="Alertas sanitarias y de stock"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-amber-900 font-medium text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Alertas activas de inventario</span>
          </div>
          <div className="text-xs text-amber-900 space-y-1">
            {alertas.vencidos.length > 0 && (
              <p>
                <strong>Vencidos ({alertas.vencidos.length}):</strong>{' '}
                {alertas.vencidos.map((m) => `${m.nombre} (${formatearFechaCorta(m.fechaVencimiento)})`).join(', ')}
              </p>
            )}
            {alertas.stockBajo.length > 0 && (
              <p>
                <strong>Stock bajo ({alertas.stockBajo.length}):</strong>{' '}
                {alertas.stockBajo.map((m) => `${m.nombre} (${m.stock} uds.)`).join(', ')}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Búsqueda y filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="buscar-farmacia" className="sr-only">
            Buscar medicamento
          </label>
          <input
            id="buscar-farmacia"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por código, nombre, categoría o laboratorio..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'vigentes', label: 'Vigentes' },
              { id: 'stock_bajo', label: 'Stock bajo' },
              { id: 'vencidos', label: 'Vencidos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltroEstado(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filtroEstado === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla de medicamentos */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Medicamento</th>
                <th className="py-3 px-4">Categoría / Lab.</th>
                <th className="py-3 px-4 text-right">Precio</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Vencimiento</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Cargando medicamentos...
                  </td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No se encontraron medicamentos con los criterios actuales.
                  </td>
                </tr>
              ) : (
                filtrados.map((med) => {
                  const vencido = estaVencido(med.fechaVencimiento);
                  const porVencer = estaPorVencer(med.fechaVencimiento);
                  const stockBajo = esStockBajo(med.stock);
                  return (
                    <tr key={med.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {med.codigo}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {med.nombre}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <span>{med.categoria}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{med.laboratorio}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatearSoles(med.precio)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          stockBajo ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {med.stock} uds.
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {formatearFechaCorta(med.fechaVencimiento)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {vencido ? (
                          <span className="text-red-700 font-medium">Vencido</span>
                        ) : stockBajo ? (
                          <span className="text-amber-700 font-medium">Stock bajo</span>
                        ) : porVencer ? (
                          <span className="text-amber-700 font-medium">Por vencer</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">Vigente</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setVentaMed(med);
                              setVentaCantidad('1');
                              setVentaCliente('');
                            }}
                            disabled={vencido || med.stock <= 0}
                            aria-label={`Vender ${med.nombre}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Vender
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEditar(med)}
                            aria-label={`Editar ${med.nombre}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {confirmEliminarId === med.id ? (
                            <button
                              type="button"
                              onClick={() => handleEliminar(med)}
                              aria-label={`Confirmar eliminar ${med.nombre}`}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmEliminarId(med.id)}
                              aria-label={`Eliminar ${med.nombre}`}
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

      {/* Historial de ventas */}
      <section aria-label="Historial de ventas de farmacia" className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Historial de Ventas Recientes
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Fecha</th>
                  <th className="py-2.5 px-4">Medicamento</th>
                  <th className="py-2.5 px-4">Cliente</th>
                  <th className="py-2.5 px-4 text-right">Cant.</th>
                  <th className="py-2.5 px-4 text-right">P. Unit.</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {ventas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      Aún no se han registrado ventas.
                    </td>
                  </tr>
                ) : (
                  ventas.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {formatearFechaHora(v.fecha)}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {v.nombreMedicamento}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{v.cliente}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {v.cantidad}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatearSoles(v.precioUnitario)}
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

      {/* Modal Crear / Editar Medicamento */}
      {modalFormAbierto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-med-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-med-titulo" className="font-display text-lg font-semibold text-slate-900">
                {editandoId ? 'Editar Medicamento' : 'Registrar Medicamento'}
              </h3>
              <button
                type="button"
                onClick={() => setModalFormAbierto(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar formulario de medicamento"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardar} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="med-codigo" className="block text-xs font-medium text-slate-700 mb-1">
                    Código *
                  </label>
                  <input
                    id="med-codigo"
                    type="text"
                    value={form.codigo}
                    onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                    placeholder="Ej. FAR-205"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.codigo && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.codigo}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="med-vencimiento" className="block text-xs font-medium text-slate-700 mb-1">
                    Fecha de Vencimiento *
                  </label>
                  <input
                    id="med-vencimiento"
                    type="date"
                    value={form.fechaVencimiento}
                    onChange={(e) => setForm({ ...form, fechaVencimiento: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.fechaVencimiento && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.fechaVencimiento}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="med-nombre" className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre del Medicamento *
                </label>
                <input
                  id="med-nombre"
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Naproxeno 550 mg"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {erroresForm.nombre && (
                  <p className="text-xs text-red-600 mt-1">{erroresForm.nombre}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="med-categoria" className="block text-xs font-medium text-slate-700 mb-1">
                    Categoría *
                  </label>
                  <input
                    id="med-categoria"
                    type="text"
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    placeholder="Ej. Analgésicos"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.categoria && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.categoria}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="med-laboratorio" className="block text-xs font-medium text-slate-700 mb-1">
                    Laboratorio *
                  </label>
                  <input
                    id="med-laboratorio"
                    type="text"
                    value={form.laboratorio}
                    onChange={(e) => setForm({ ...form, laboratorio: e.target.value })}
                    placeholder="Ej. Genfar Perú"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {erroresForm.laboratorio && (
                    <p className="text-xs text-red-600 mt-1">{erroresForm.laboratorio}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="med-precio" className="block text-xs font-medium text-slate-700 mb-1">
                    Precio Unitario (S/) *
                  </label>
                  <input
                    id="med-precio"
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
                  <label htmlFor="med-stock" className="block text-xs font-medium text-slate-700 mb-1">
                    Stock Inicial *
                  </label>
                  <input
                    id="med-stock"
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
                  {guardando ? 'Guardando...' : 'Guardar Medicamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registrar Venta */}
      {ventaMed && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-venta-med-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-venta-med-titulo" className="font-display text-lg font-semibold text-slate-900">
                Registrar Venta de Medicamento
              </h3>
              <button
                type="button"
                onClick={() => setVentaMed(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar ventana de venta"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-1">
              <p className="font-medium text-slate-900">{ventaMed.nombre}</p>
              <p className="text-xs text-slate-600 tabular-nums">
                Precio: {formatearSoles(ventaMed.precio)} · Stock disponible: {ventaMed.stock} uds.
              </p>
            </div>

            <form onSubmit={handleRegistrarVenta} className="space-y-4">
              <div>
                <label htmlFor="venta-med-cliente" className="block text-xs font-medium text-slate-700 mb-1">
                  Cliente
                </label>
                <input
                  id="venta-med-cliente"
                  type="text"
                  value={ventaCliente}
                  onChange={(e) => setVentaCliente(e.target.value)}
                  placeholder="Nombre del cliente (opcional)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="venta-med-cantidad" className="block text-xs font-medium text-slate-700 mb-1">
                  Cantidad *
                </label>
                <input
                  id="venta-med-cantidad"
                  type="number"
                  min="1"
                  max={ventaMed.stock}
                  step="1"
                  value={ventaCantidad}
                  onChange={(e) => setVentaCantidad(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-between py-2 border-t border-slate-100 text-sm">
                <span className="text-slate-600">Total a cobrar:</span>
                <span className="font-mono tabular-nums text-lg font-bold text-slate-900">
                  {formatearSoles(ventaMed.precio * (Number(ventaCantidad) || 0))}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVentaMed(null)}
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
