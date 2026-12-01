import { useCallback, useEffect, useState } from 'react';
import type { DashboardResumen, ModuloId } from './domain/types.ts';
import { api } from './services/api.ts';
import { Layout, type ToastMessage } from './components/Layout.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { FarmaciaView } from './components/FarmaciaView.tsx';
import { RopaView } from './components/RopaView.tsx';
import { FerreteriaView } from './components/FerreteriaView.tsx';
import { HamburguesasView } from './components/HamburguesasView.tsx';
import { CalidadDevOpsView } from './components/CalidadDevOpsView.tsx';

export default function App() {
  const [moduloActivo, setModuloActivo] = useState<ModuloId>('dashboard');
  const [resumenDashboard, setResumenDashboard] =
    useState<DashboardResumen | null>(null);
  const [cargandoDashboard, setCargandoDashboard] = useState(true);
  const [restaurando, setRestaurando] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notificar = useCallback((tipo: 'exito' | 'error', texto: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, tipo, texto }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const cerrarToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const cargarDashboard = useCallback(async () => {
    try {
      const data = await api.getDashboard();
      setResumenDashboard(data);
    } catch (err) {
      notificar(
        'error',
        err instanceof Error ? err.message : 'Error al cargar indicadores.'
      );
    } finally {
      setCargandoDashboard(false);
    }
  }, [notificar]);

  useEffect(() => {
    void cargarDashboard();
  }, [cargarDashboard]);

  const handleRestaurarDemo = async () => {
    setRestaurando(true);
    try {
      await api.resetDemo();
      await cargarDashboard();
      const moduloActual = moduloActivo;
      setModuloActivo('dashboard');
      setTimeout(() => setModuloActivo(moduloActual), 0);
      notificar('exito', 'Datos de ejemplo restaurados correctamente.');
    } catch (err) {
      notificar(
        'error',
        err instanceof Error ? err.message : 'No se pudieron restaurar los datos.'
      );
    } finally {
      setRestaurando(false);
    }
  };

  return (
    <Layout
      moduloActivo={moduloActivo}
      onCambiarModulo={setModuloActivo}
      onRestaurarDemo={() => void handleRestaurarDemo()}
      restaurando={restaurando}
      toasts={toasts}
      onCerrarToast={cerrarToast}
    >
      {moduloActivo === 'dashboard' && (
        <DashboardView
          resumen={resumenDashboard}
          cargando={cargandoDashboard}
          onIrModulo={setModuloActivo}
        />
      )}
      {moduloActivo === 'farmacia' && (
        <FarmaciaView
          onNotificar={notificar}
          onCambioDatos={() => void cargarDashboard()}
        />
      )}
      {moduloActivo === 'ropa' && (
        <RopaView
          onNotificar={notificar}
          onCambioDatos={() => void cargarDashboard()}
        />
      )}
      {moduloActivo === 'ferreteria' && (
        <FerreteriaView
          onNotificar={notificar}
          onCambioDatos={() => void cargarDashboard()}
        />
      )}
      {moduloActivo === 'hamburguesas' && (
        <HamburguesasView
          onNotificar={notificar}
          onCambioDatos={() => void cargarDashboard()}
        />
      )}
      {moduloActivo === 'calidad' && <CalidadDevOpsView />}
    </Layout>
  );
}
