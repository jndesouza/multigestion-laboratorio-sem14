import { expect, test } from '@playwright/test';

test.describe('Módulo 3: Ferretería Valorizada (Pruebas de Caja Negra)', () => {
  test.beforeEach(async ({ page, request }) => {
    await request.post('/api/reset-demo');
    await page.goto('/');
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Ferretería/i })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Inventario Valorizado de Ferretería', exact: true })
    ).toBeVisible();
  });

  test('CN-FER-01: Muestra valorización por producto y valor total del inventario', async ({ page }) => {
    await expect(page.getByTestId('ferreteria-valor-total')).toHaveText('S/ 9,309.00');
    await expect(page.getByRole('cell', { name: 'S/ 2,940.00', exact: true })).toBeVisible();
  });

  test('CN-FER-02: Registra artículo válido e incrementa el valor total', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo Artículo' }).click();
    await page.getByLabel('Código *').fill('FER-903');
    await page.getByLabel('Categoría *').fill('Herramientas');
    await page.getByLabel('Descripción *').fill('Amoladora Angular 850W');
    await page.getByLabel('Proveedor *').fill('Makita Perú');
    await page.getByLabel('Costo Unitario (S/) *').fill('150');
    await page.getByLabel('Stock *').fill('4');
    await page.getByRole('button', { name: 'Guardar Artículo' }).click();

    await expect(
      page.locator('table').first().getByRole('cell', { name: 'Amoladora Angular 850W', exact: true })
    ).toBeVisible();
    await expect(page.getByTestId('ferreteria-valor-total')).toHaveText('S/ 9,909.00');
  });

  test('CN-FER-03: Registra entrada de stock y actualiza valorización e historial', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Registrar movimiento Taladro Percutor 750W Profesional' })
      .click();
    await page.getByLabel('Cantidad *').fill('2');
    await page.getByLabel('Motivo / Referencia *').fill('Ingreso factura F002-99');
    await page.getByRole('button', { name: 'Confirmar Movimiento' }).click();

    await expect(
      page.getByRole('cell', { name: 'Ingreso factura F002-99', exact: true })
    ).toBeVisible();
    await expect(page.getByTestId('ferreteria-valor-total')).toHaveText('S/ 9,799.00');
  });

  test('CN-FER-04: Bloquea salida superior al stock disponible', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Registrar movimiento Taladro Percutor 750W Profesional' })
      .click();
    await page.getByRole('button', { name: 'Salida (-)' }).click();
    await page.getByLabel('Cantidad *').fill('999');
    await page.getByLabel('Motivo / Referencia *').fill('Despacho inválido');
    await page.getByRole('button', { name: 'Confirmar Movimiento' }).click();

    await expect(page.getByText(/Stock insuficiente para salida/i)).toBeVisible();
  });

  test('CN-FER-05: Valida costo unitario cero o campos obligatorios vacíos', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo Artículo' }).click();
    await page.getByLabel('Costo Unitario (S/) *').fill('0');
    await page.getByRole('button', { name: 'Guardar Artículo' }).click();

    await expect(page.getByText('El código debe tener al menos 2 caracteres.')).toBeVisible();
    await expect(page.getByText('El costo unitario debe ser mayor a S/ 0.00.')).toBeVisible();
  });
});
