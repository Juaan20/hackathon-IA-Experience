// Va el último (orden alfabético): recarga la demo y cambia los datos que comparten los demás specs.
import { expect, test } from '@playwright/test';

test('«Reiniciar demo» en Ajustes recarga El Somarda y el panel de hoy sale lleno', async ({ page }) => {
  await page.goto('/dueno/ajustes');
  await page.getByRole('button', { name: 'Reiniciar demo' }).click();
  await page.getByRole('button', { name: 'Sí, reiniciar la demo' }).click();
  await expect(page.getByText('Demo reiniciada. Se han vuelto a cargar los datos de hoy.')).toBeVisible({ timeout: 15_000 });

  await page.goto('/panel');
  await expect(page.getByText('Todavía no hay ventas hoy')).toHaveCount(0);
  await expect(page.getByText(/Última venta, a las/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Mesa 13 · 24 min/i)).toBeVisible();
});
