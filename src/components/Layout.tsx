import React, { useState } from 'react';
import {
  LayoutDashboard,
  Pill,
  Sun,
  Wrench,
  UtensilsCrossed,
  ShieldCheck,
  Menu,
  X,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { ModuloId } from '../domain/types.ts';

export interface ToastMessage {
  id: number;
  tipo: 'exito' | 'error';
  texto: string;
}

interface LayoutProps {
  moduloActivo: ModuloId;
  onCambiarModulo: (modulo: ModuloId) => void;
  onRestaurarDemo: () => void;
  restaurando?: boolean;
  toasts: ToastMessage[];
  onCerrarToast: (id: number) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: ModuloId;
  etiqueta: string;
  subtitulo: string;
  icono: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    etiqueta: 'Resumen General',
    subtitulo: 'Vista consolidada',
    icono: LayoutDashboard,
  },
  {
    id: 'farmacia',
    etiqueta: 'Farmacia',
    subtitulo: 'Inventario y vencimientos',
    icono: Pill,
  },
  {
    id: 'ropa',
    etiqueta: 'Ropa de Verano',
    subtitulo: 'Tallas, colores y ventas',
    icono: Sun,
  },
  {
    id: 'ferreteria',
    etiqueta: 'Ferretería',
    subtitulo: 'Inventario valorizado',
    icono: Wrench,
  },
  {
    id: 'hamburguesas',
    etiqueta: 'Hamburguesería',
    subtitulo: 'Pedidos y cocina',
    icono: UtensilsCrossed,
  },
  {
    id: 'calidad',
    etiqueta: 'Calidad y DevOps',
    subtitulo: 'Pruebas y CI/CD',
    icono: ShieldCheck,
  },
];

const TITULOS_VISTA: Record<ModuloId, string> = {
  dashboard: 'Resumen General',
  farmacia: 'Módulo 1 · Gestión de Farmacias',
  ropa: 'Módulo 2 · Ropa de Verano',
  ferreteria: 'Módulo 3 · Inventario Valorizado de Ferretería',
  hamburguesas: 'Módulo 4 · Pedidos de Hamburguesas',
  calidad: 'Calidad y DevOps',
};

export function Layout({
  moduloActivo,
  onCambiarModulo,
  onRestaurarDemo,
  restaurando = false,
  toasts,
  onCerrarToast,
  children,
}: LayoutProps) {
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const seleccionarModulo = (id: ModuloId) => {
    onCambiarModulo(id);
    setMenuMovilAbierto(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Backdrop móvil */}
      {menuMovilAbierto && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMenuMovilAbierto(false)}
          aria-hidden="true"
        />
      )}

      {/* Menú lateral de navegación */}
      <aside
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0 ${
          menuMovilAbierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-slate-900">
              MultiGestión
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Laboratorio Semana 14</p>
          </div>
          <button
            type="button"
            onClick={() => setMenuMovilAbierto(false)}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar menú lateral"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icono = item.icono;
            const activo = moduloActivo === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => seleccionarModulo(item.id)}
                aria-current={activo ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors ${
                  activo
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icono
                  className={`w-4 h-4 shrink-0 ${
                    activo ? 'text-white' : 'text-slate-500'
                  }`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium whitespace-nowrap truncate">
                    {item.etiqueta}
                  </span>
                  <span
                    className={`block text-[11px] truncate ${
                      activo ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {item.subtitulo}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/avatar_admin_1796100006530.jpg"
              alt="Responsable de operaciones"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                Ingeniería de Software
              </p>
              <p className="text-xs text-slate-500 truncate">Moneda: Soles (S/)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRestaurarDemo}
            disabled={restaurando}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {restaurando ? 'Restaurando...' : 'Restaurar datos demo'}
          </button>
        </div>
      </aside>

      {/* Contenido principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Barra superior de 3 zonas */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuMovilAbierto(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Abrir menú de navegación"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-medium text-slate-500 hidden sm:inline whitespace-nowrap">
                MultiGestión
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {TITULOS_VISTA[moduloActivo]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => seleccionarModulo('calidad')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Calidad y DevOps
            </button>
          </div>
        </header>

        {/* Notificaciones toast */}
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                role={t.tipo === 'error' ? 'alert' : 'status'}
                className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-lg border shadow-sm bg-white ${
                  t.tipo === 'error' ? 'border-red-300' : 'border-emerald-300'
                }`}
              >
                {t.tipo === 'error' ? (
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <p className="text-sm text-slate-800 flex-1">{t.texto}</p>
                <button
                  type="button"
                  onClick={() => onCerrarToast(t.id)}
                  className="text-slate-400 hover:text-slate-700 p-0.5"
                  aria-label="Cerrar notificación"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
