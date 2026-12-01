import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  CategoriaMenu,
  ItemCarrito,
  PedidoHamburguesa,
  ProductoMenu,
} from '../domain/types.ts';
import {
  actualizarCantidadCarrito,
  agregarItemCarrito,
  calcularEstadisticasPedidos,
  calcularTotalCarrito,
  ETIQUETAS_CATEGORIA_MENU,
  ETIQUETAS_ESTADO_PEDIDO,
  obtenerSiguienteEstadoPedido,
  validarPedido,
  validarProductoMenu,
  type ProductoMenuInput,
} from '../domain/hamburguesas.ts';
import { formatearFechaHora, formatearSoles } from '../domain/formatters.ts';
import { api } from '../services/api.ts';

interface HamburguesasViewProps {
  onNotificar: (tipo: 'exito' | 'error', texto: string) => void;
  onCambioDatos: () => void;
}

const PRODUCTO_VACIO: ProductoMenuInput = {
  nombre: '',
  categoria: 'hamburguesa',
  descripcion: '',
  precio: 0,
  disponible: true,
};

export function HamburguesasView({
  onNotificar,
  onCambioDatos,
}: HamburguesasViewProps) {
  const [menu, setMenu] = useState<ProductoMenu[]>([]);
  const [pedidos, setPedidos] = useState<PedidoHamburguesa[]>([]);
  const [cargando, setCargando] = useState(true);

  const [filtroCat, setFiltroCat] = useState<'todas' | CategoriaMenu>('todas');
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [cliente, setCliente] = useState('');
  const [notas, setNotas] = useState('');
  const [enviandoPedido, setEnviandoPedido] = useState(false);

  const [modalProductoAbierto, setModalProductoAbierto] = useState(false);
  const [nuevoProd, setNuevoProd] = useState<ProductoMenuInput>(PRODUCTO_VACIO);
  const [erroresProd, setErroresProd] = useState<Record<string, string>>({});
  const [guardandoProd, setGuardandoProd] = useState(false);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [m, p] = await Promise.all([
        api.getMenuHamburguesas(),
        api.getPedidosHamburguesas(),
      ]);
      setMenu(m);
      setPedidos(p);
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'Error al cargar pedidos y carta.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarDatos();
  }, []);

  const menuFiltrado =
    filtroCat === 'todas' ? menu : menu.filter((m) => m.categoria === filtroCat);

  const totalesCarrito = calcularTotalCarrito(carrito);
  const stats = calcularEstadisticasPedidos(pedidos);

  const handleAgregarAlCarrito = (producto: ProductoMenu) => {
    setCarrito((prev) => agregarItemCarrito(prev, producto, 1));
  };

  const handleConfirmarPedido = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = validarPedido(cliente, carrito);
    if (!val.valid) {
      onNotificar('error', Object.values(val.errors)[0] ?? 'Revisa el pedido.');
      return;
    }
    setEnviandoPedido(true);
    try {
      const creado = await api.crearPedidoHamburguesa({
        cliente: cliente.trim(),
        notas: notas.trim() || undefined,
        items: carrito,
      });
      setPedidos((prev) => [creado, ...prev]);
      setCarrito([]);
      setCliente('');
      setNotas('');
      onNotificar(
        'exito',
        `Pedido ${creado.numeroOrden} registrado por ${formatearSoles(creado.total)}.`
      );
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo registrar el pedido.'
      );
    } finally {
      setEnviandoPedido(false);
    }
  };

  const handleAvanzarEstado = async (pedido: PedidoHamburguesa) => {
    const siguiente = obtenerSiguienteEstadoPedido(pedido.estado);
    if (!siguiente) return;
    try {
      const actualizado = await api.avanzarEstadoPedido(pedido.id, siguiente);
      setPedidos((prev) =>
        prev.map((p) => (p.id === actualizado.id ? actualizado : p))
      );
      onNotificar(
        'exito',
        `Pedido ${actualizado.numeroOrden} pasó a "${ETIQUETAS_ESTADO_PEDIDO[actualizado.estado]}".`
      );
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'No se pudo actualizar el estado.'
      );
    }
  };

  const handleGuardarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...nuevoProd, precio: Number(nuevoProd.precio) };
    const val = validarProductoMenu(payload);
    if (!val.valid) {
      setErroresProd(val.errors);
      onNotificar('error', 'Completa los campos del nuevo producto del menú.');
      return;
    }
    setGuardandoProd(true);
    try {
      const creado = await api.createProductoMenu(payload);
      setMenu((prev) => [...prev, creado]);
      setModalProductoAbierto(false);
      setNuevoProd(PRODUCTO_VACIO);
      onNotificar('exito', `Producto "${creado.nombre}" agregado a la carta.`);
      onCambioDatos();
    } catch (err) {
      onNotificar(
        'error',
        err instanceof Error ? err.message : 'Error al agregar producto.'
      );
    } finally {
      setGuardandoProd(false);
    }
  };

  const colorEstadoTexto = (estado: PedidoHamburguesa['estado']) => {
    if (estado === 'pendiente') return 'text-amber-700';
    if (estado === 'en_preparacion') return 'text-blue-700';
    if (estado === 'listo') return 'text-emerald-700';
    return 'text-slate-700';
  };

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Pedidos de Venta de Hamburguesas
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Catálogo de hamburguesas, bebidas y complementos con carrito y flujo de estados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNuevoProd(PRODUCTO_VACIO);
            setErroresProd({});
            setModalProductoAbierto(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nuevo Ítem en Carta
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Pendientes / Cocina</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {stats.pendientes + stats.enPreparacion}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Listos para Entregar</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 mt-1">
            {stats.listos}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Pedidos Entregados</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {stats.entregados}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Ventas Totales</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 mt-1">
            {formatearSoles(stats.ingresosTotales)}
          </p>
        </div>
      </div>

      {/* Punto de venta: Catálogo + Carrito */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Catálogo */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(
              [
                { id: 'todas', label: 'Toda la Carta' },
                { id: 'hamburguesa', label: 'Hamburguesas' },
                { id: 'bebida', label: 'Bebidas' },
                { id: 'complemento', label: 'Complementos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltroCat(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filtroCat === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {cargando ? (
            <p className="text-sm text-slate-500 py-8">Cargando carta...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {menuFiltrado.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                      {item.imagenUrl ? (
                        <img
                          src={item.imagenUrl}
                          alt={item.nombre}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-4 text-center">
                          <UtensilsCrossed className="w-8 h-8 mb-2 text-slate-400" />
                          <span className="text-xs font-medium">
                            {ETIQUETAS_CATEGORIA_MENU[item.categoria]}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="text-xs text-slate-500">
                        {ETIQUETAS_CATEGORIA_MENU[item.categoria]}
                      </p>
                      <h3 className="font-display font-semibold text-base text-slate-900">
                        {item.nombre}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {item.descripcion}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-2 flex items-center justify-between border-t border-slate-100">
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatearSoles(item.precio)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAgregarAlCarrito(item)}
                      aria-label={`Agregar ${item.nombre}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Carrito de Compras */}
        <aside
          aria-label="Carrito de compras"
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 lg:sticky lg:top-24"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-slate-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Carrito de Pedido
              </h3>
            </div>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {totalesCarrito.cantidadItems} ítems
            </span>
          </div>

          {carrito.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Selecciona productos de la carta para armar un pedido.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {carrito.map((item) => (
                <li
                  key={item.productoId}
                  className="py-2.5 flex items-center justify-between gap-2 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate">
                      {item.nombre}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      {formatearSoles(item.precioUnitario)} c/u
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setCarrito((prev) =>
                          actualizarCantidadCarrito(
                            prev,
                            item.productoId,
                            item.cantidad - 1
                          )
                        )
                      }
                      aria-label={`Disminuir cantidad de ${item.nombre}`}
                      className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono tabular-nums text-xs w-6 text-center">
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCarrito((prev) =>
                          actualizarCantidadCarrito(
                            prev,
                            item.productoId,
                            item.cantidad + 1
                          )
                        )
                      }
                      aria-label={`Aumentar cantidad de ${item.nombre}`}
                      className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCarrito((prev) =>
                          actualizarCantidadCarrito(prev, item.productoId, 0)
                        )
                      }
                      aria-label={`Quitar ${item.nombre} del carrito`}
                      className="p-1 text-slate-400 hover:text-red-600 ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-slate-100 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600 text-xs">
              <span>Op. Gravada (Subtotal)</span>
              <span className="font-mono tabular-nums">
                {formatearSoles(totalesCarrito.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 text-xs">
              <span>IGV (18% incluido)</span>
              <span className="font-mono tabular-nums">
                {formatearSoles(totalesCarrito.igv)}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-slate-900 pt-1">
              <span>Total a Pagar</span>
              <span
                data-testid="carrito-total"
                className="font-mono tabular-nums text-lg"
              >
                {formatearSoles(totalesCarrito.total)}
              </span>
            </div>
          </div>

          <form onSubmit={handleConfirmarPedido} noValidate className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="pedido-cliente" className="block text-xs font-medium text-slate-700 mb-1">
                Nombre del Cliente *
              </label>
              <input
                id="pedido-cliente"
                type="text"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Ej. Sofía Paredes"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="pedido-notas" className="block text-xs font-medium text-slate-700 mb-1">
                Notas de cocina
              </label>
              <input
                id="pedido-notas"
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Ej. Sin ají, para llevar"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={enviandoPedido}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
            >
              {enviandoPedido ? 'Registrando pedido...' : 'Confirmar Pedido'}
            </button>
          </form>
        </aside>
      </div>

      {/* Cola de Pedidos e Historial */}
      <section aria-label="Seguimiento de pedidos e historial" className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Seguimiento de Pedidos e Historial de Ventas
        </h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Orden</th>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Detalle</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Flujo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {pedidos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      No hay pedidos registrados.
                    </td>
                  </tr>
                ) : (
                  pedidos.map((ped) => {
                    const siguiente = obtenerSiguienteEstadoPedido(ped.estado);
                    return (
                      <tr key={ped.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {ped.numeroOrden}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {formatearFechaHora(ped.fecha)}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {ped.cliente}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {ped.items
                            .map((it) => `${it.cantidad}x ${it.nombre}`)
                            .join(', ')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatearSoles(ped.total)}
                        </td>
                        <td
                          className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${colorEstadoTexto(
                            ped.estado
                          )}`}
                        >
                          {ETIQUETAS_ESTADO_PEDIDO[ped.estado]}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {siguiente ? (
                            <button
                              type="button"
                              onClick={() => handleAvanzarEstado(ped)}
                              aria-label={`Avanzar ${ped.numeroOrden} a ${ETIQUETAS_ESTADO_PEDIDO[siguiente]}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md"
                            >
                              <span>{ETIQUETAS_ESTADO_PEDIDO[siguiente]}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Completado</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Modal Nuevo Ítem Carta */}
      {modalProductoAbierto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-prod-menu-titulo"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="modal-prod-menu-titulo" className="font-display text-lg font-semibold text-slate-900">
                Agregar Producto al Menú
              </h3>
              <button
                type="button"
                onClick={() => setModalProductoAbierto(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Cerrar formulario de menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarProducto} noValidate className="space-y-4">
              <div>
                <label htmlFor="menu-nombre" className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre *
                </label>
                <input
                  id="menu-nombre"
                  type="text"
                  value={nuevoProd.nombre}
                  onChange={(e) =>
                    setNuevoProd({ ...nuevoProd, nombre: e.target.value })
                  }
                  placeholder="Ej. Hamburguesa Hawaiana"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {erroresProd.nombre && (
                  <p className="text-xs text-red-600 mt-1">{erroresProd.nombre}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="menu-categoria" className="block text-xs font-medium text-slate-700 mb-1">
                    Categoría *
                  </label>
                  <select
                    id="menu-categoria"
                    value={nuevoProd.categoria}
                    onChange={(e) =>
                      setNuevoProd({
                        ...nuevoProd,
                        categoria: e.target.value as CategoriaMenu,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="hamburguesa">Hamburguesa</option>
                    <option value="bebida">Bebida</option>
                    <option value="complemento">Complemento</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="menu-precio" className="block text-xs font-medium text-slate-700 mb-1">
                    Precio (S/) *
                  </label>
                  <input
                    id="menu-precio"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={nuevoProd.precio || ''}
                    onChange={(e) =>
                      setNuevoProd({
                        ...nuevoProd,
                        precio: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                  {erroresProd.precio && (
                    <p className="text-xs text-red-600 mt-1">{erroresProd.precio}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="menu-descripcion" className="block text-xs font-medium text-slate-700 mb-1">
                  Descripción *
                </label>
                <textarea
                  id="menu-descripcion"
                  rows={2}
                  value={nuevoProd.descripcion}
                  onChange={(e) =>
                    setNuevoProd({ ...nuevoProd, descripcion: e.target.value })
                  }
                  placeholder="Ingredientes o presentación del producto"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                {erroresProd.descripcion && (
                  <p className="text-xs text-red-600 mt-1">{erroresProd.descripcion}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalProductoAbierto(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoProd}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                >
                  {guardandoProd ? 'Guardando...' : 'Agregar al Menú'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
