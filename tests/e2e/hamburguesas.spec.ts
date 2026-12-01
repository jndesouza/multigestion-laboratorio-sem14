import { expect, test } from '@playwright/test';

test.describe('Módulo 4: Pedidos de Hamburguesas (Pruebas de Caja Negra)', () => {
  test.beforeEach(async ({ page, request }) => {
    await request.post('/api/reset-demo');
    await page.goto('/');
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Hamburguesería/i })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Pedidos de Venta de Hamburguesas' })
    ).toBeVisible();
  });

  test('CN-HAM-01: Filtra la carta por categoría Bebidas', async ({ page }) => {
    await page.getByRole('button', { name: 'Bebidas', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Limonada Hierbabuena 500ml' })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Clásica Parrillera' })
    ).not.toBeVisible();
  });

  test('CN-HAM-02: Agrega productos al carrito y calcula importe total en S/', async ({ page }) => {
    await page.getByRole('button', { name: 'Agregar Clásica Parrillera' }).click();
    await page.getByRole('button', { name: 'Agregar Limonada Hierbabuena 500ml' }).click();

    await expect(page.getByTestId('carrito-total')).toHaveText('S/ 32.40');
  });

  test('CN-HAM-03: Valida carrito vacío o cliente obligatorio al confirmar pedido', async ({ page }) => {
    await page.getByRole('button', { name: 'Confirmar Pedido' }).click();
    await expect(page.getByText(/El nombre del cliente es obligatorio/i)).toBeVisible();

    await page.getByLabel('Nombre del Cliente *').fill('Pedro');
    await page.getByRole('button', { name: 'Confirmar Pedido' }).click();
    await expect(page.getByText(/Agrega al menos un producto al carrito/i)).toBeVisible();
  });

  test('CN-HAM-04: Registra pedido completo en estado Pendiente', async ({ page }) => {
    await page.getByRole('button', { name: 'Agregar Royal Doble Bacon' }).click();
    await page.getByLabel('Nombre del Cliente *').fill('Sofía Paredes');
    await page.getByRole('button', { name: 'Confirmar Pedido' }).click();

    await expect(page.getByText(/ORD-004 registrado por S\/ 29\.90/i)).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Sofía Paredes' })).toBeVisible();
  });

  test('CN-HAM-05: Avanza estado del pedido hasta Entregado y persiste tras recargar', async ({ page }) => {
    await page.getByRole('button', { name: 'Avanzar ORD-003 a En preparación' }).click();
    await expect(page.getByText(/ORD-003 pasó a "En preparación"/i)).toBeVisible();

    await page.getByRole('button', { name: 'Avanzar ORD-003 a Listo' }).click();
    await page.getByRole('button', { name: 'Avanzar ORD-003 a Entregado' }).click();

    await page.reload();
    await page
      .getByLabel('Navegación principal')
      .getByRole('button', { name: /Hamburguesería/i })
      .click();
    const filaOrd3 = page.locator('tr', { hasText: 'ORD-003' });
    await expect(filaOrd3.getByText('Entregado')).toBeVisible();
  });
});
