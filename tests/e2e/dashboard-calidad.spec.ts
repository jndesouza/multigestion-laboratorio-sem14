import { expect, test } from '@playwright/test';

test.describe('Dashboard Principal y Sección Calidad y DevOps', () => {
  test('Navega desde Dashboard hacia Calidad y DevOps y muestra casos y pipeline', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Panel Central de Operaciones' })).toBeVisible();
    await expect(page.getByText('Sistema de Gestión de Farmacias')).toBeVisible();
    await expect(page.getByText('Artículos de Ropa de Verano')).toBeVisible();
    await expect(page.getByText('Inventario Valorizado de Ferretería')).toBeVisible();
    await expect(page.getByText('Pedidos de Venta de Hamburguesas')).toBeVisible();

    await page.getByRole('button', { name: 'Ver Calidad y DevOps' }).click();
    await expect(
      page.getByRole('heading', { name: 'Calidad de Software y Pipeline DevOps' })
    ).toBeVisible();
    await expect(page.getByText('CN-FAR-01')).toBeVisible();
    await expect(page.getByText('Arquitectura del Pipeline CI/CD (GitHub Actions + Cloud Run)')).toBeVisible();
  });
});
