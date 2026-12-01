import { expect, test } from '@playwright/test';

test.describe('Módulo 1: Farmacia (Pruebas de Caja Negra)', () => {
  test.beforeEach(async ({ page, request }) => {
    await request.post('/api/reset-demo');
    await page.goto('/');
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Farmacia/i })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Gestión de Farmacias', exact: true })
    ).toBeVisible();
  });

  test('CN-FAR-01: Muestra alertas de stock bajo y medicamentos vencidos', async ({ page }) => {
    await expect(page.getByText('Alertas activas de inventario')).toBeVisible();
    await expect(page.getByTestId('farmacia-kpi-stock-bajo')).toHaveText('2');
    await expect(page.getByTestId('farmacia-kpi-vencidos')).toHaveText('1');
  });

  test('CN-FAR-02: Registra un medicamento válido y persiste tras recargar', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo Medicamento' }).click();
    await page.getByLabel('Código *').fill('FAR-901');
    await page.getByLabel('Fecha de Vencimiento *').fill('2028-05-10');
    await page.getByLabel('Nombre del Medicamento *').fill('Cetirizina 10 mg');
    await page.getByLabel('Categoría *').fill('Antihistamínicos');
    await page.getByLabel('Laboratorio *').fill('Genfar Perú');
    await page.getByLabel('Precio Unitario (S/) *').fill('16.50');
    await page.getByLabel('Stock Inicial *').fill('30');
    await page.getByRole('button', { name: 'Guardar Medicamento' }).click();

    await expect(
      page.getByRole('cell', { name: 'Cetirizina 10 mg', exact: true })
    ).toBeVisible();

    await page.reload();
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Farmacia/i })
      .click();
    await expect(
      page.getByRole('cell', { name: 'Cetirizina 10 mg', exact: true })
    ).toBeVisible();
  });

  test('CN-FAR-03: Rechaza formulario con campos obligatorios vacíos y precio inválido', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo Medicamento' }).click();
    await page.getByRole('button', { name: 'Guardar Medicamento' }).click();

    await expect(page.getByText('El código debe tener al menos 2 caracteres.')).toBeVisible();
    await expect(page.getByText('El nombre del medicamento es obligatorio.')).toBeVisible();
    await expect(page.getByText('El precio debe ser mayor a S/ 0.00.')).toBeVisible();
  });

  test('CN-FAR-04: Filtra medicamentos por texto de búsqueda y estado', async ({ page }) => {
    const tablaInventario = page.locator('table').first();
    await page.getByPlaceholder(/Buscar por código/i).fill('Omeprazol');
    await expect(
      tablaInventario.getByRole('cell', { name: 'Omeprazol 20 mg (Frasco x 30)', exact: true })
    ).toBeVisible();
    await expect(
      tablaInventario.getByRole('cell', { name: 'Paracetamol 500 mg (Caja x 20)', exact: true })
    ).not.toBeVisible();

    await page.getByPlaceholder(/Buscar por código/i).fill('');
    await page.getByRole('button', { name: 'Vencidos', exact: true }).click();
    await expect(
      tablaInventario.getByRole('cell', { name: 'Amoxicilina 500 mg (Caja x 12)', exact: true })
    ).toBeVisible();
    await expect(
      tablaInventario.getByRole('cell', { name: 'Paracetamol 500 mg (Caja x 20)', exact: true })
    ).not.toBeVisible();
  });

  test('CN-FAR-05: Registra venta válida y descuenta stock automáticamente', async ({ page }) => {
    await page.getByRole('button', { name: 'Vender Paracetamol 500 mg (Caja x 20)' }).click();
    await page.getByLabel('Cliente').fill('Juan Pérez');
    await page.getByLabel('Cantidad *').fill('3');
    await page.getByRole('button', { name: 'Confirmar Venta' }).click();

    await expect(page.getByText(/Stock actualizado a 45/i)).toBeVisible();
    await expect(page.getByRole('cell', { name: '45 uds.', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Juan Pérez', exact: true })).toBeVisible();
  });
});
