import { expect, test } from '@playwright/test';

test.describe('Módulo 2: Ropa de Verano (Pruebas de Caja Negra)', () => {
  test.beforeEach(async ({ page, request }) => {
    await request.post('/api/reset-demo');
    await page.goto('/');
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Ropa de Verano/i })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Artículos de Ropa de Verano', exact: true })
    ).toBeVisible();
  });

  test('CN-ROP-01: Filtra prendas por categoría y talla simultáneamente', async ({ page }) => {
    const tablaPrendas = page.locator('table').first();
    await page.getByLabel('Filtrar por categoría').selectOption('Camisas');
    await page.getByLabel('Filtrar por talla').selectOption('M');

    await expect(
      tablaPrendas.getByRole('cell', { name: 'Camisa Lino Brisa', exact: true })
    ).toBeVisible();
    await expect(
      tablaPrendas.getByRole('cell', { name: 'Camisa Manga Corta Tropical', exact: true })
    ).not.toBeVisible();
    await expect(
      tablaPrendas.getByRole('cell', { name: 'Short Playa Palmeras', exact: true })
    ).not.toBeVisible();
  });

  test('CN-ROP-02: Registra una prenda válida y persiste tras recargar', async ({ page }) => {
    await page.getByRole('button', { name: 'Nueva Prenda' }).click();
    await page.getByLabel('Código *').fill('VER-902');
    await page.getByLabel('Categoría *').fill('Polos');
    await page.getByLabel('Nombre de la Prenda *').fill('Polo Oversize Palmera');
    await page.getByLabel('Talla *').selectOption('L');
    await page.getByLabel('Color *').fill('Verde Menta');
    await page.getByLabel('Precio (S/) *').fill('69.90');
    await page.getByLabel('Cantidad en Stock *').fill('15');
    await page.getByRole('button', { name: 'Guardar Prenda' }).click();

    await expect(
      page.getByRole('cell', { name: 'Polo Oversize Palmera', exact: true })
    ).toBeVisible();

    await page.reload();
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Ropa de Verano/i })
      .click();
    await expect(
      page.getByRole('cell', { name: 'Polo Oversize Palmera', exact: true })
    ).toBeVisible();
  });

  test('CN-ROP-03: Rechaza prenda con precio cero y campos obligatorios vacíos', async ({ page }) => {
    await page.getByRole('button', { name: 'Nueva Prenda' }).click();
    await page.getByLabel('Precio (S/) *').fill('0');
    await page.getByRole('button', { name: 'Guardar Prenda' }).click();

    await expect(page.getByText('El código debe tener al menos 2 caracteres.')).toBeVisible();
    await expect(page.getByText('El nombre de la prenda es obligatorio.')).toBeVisible();
    await expect(page.getByText('El precio debe ser mayor a S/ 0.00.')).toBeVisible();
  });

  test('CN-ROP-04: Edita y elimina una prenda del catálogo', async ({ page }) => {
    await page.getByRole('button', { name: 'Editar Camisa Lino Brisa' }).click();
    await page.getByLabel('Precio (S/) *').fill('99.00');
    await page.getByRole('button', { name: 'Guardar Prenda' }).click();
    await expect(page.locator('table').first().getByText('S/ 99.00')).toBeVisible();

    await page.getByRole('button', { name: 'Eliminar Camisa Lino Brisa' }).click();
    await page.getByRole('button', { name: 'Confirmar eliminar Camisa Lino Brisa' }).click();
    await expect(page.getByText('Prenda "Camisa Lino Brisa" eliminada.')).toBeVisible();
  });

  test('CN-ROP-05: Registra venta de prenda y actualiza stock', async ({ page }) => {
    await page.getByRole('button', { name: 'Vender Short Playa Palmeras' }).click();
    await page.getByLabel('Cliente').fill('Rosa Díaz');
    await page.getByLabel('Cantidad *').fill('5');
    await page.getByRole('button', { name: 'Confirmar Venta' }).click();

    await expect(page.getByRole('cell', { name: '20 uds.', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Rosa Díaz', exact: true })).toBeVisible();
  });
});
