// El panel del dueño y la IA. Sin IA_API_KEY, todo debe responder igual con el código (plantillas), no romperse.
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/panel');
  await expect(page.getByRole('heading', { name: 'Ahora mismo' })).toBeVisible();
});

test('el panel pinta sus gráficas y secciones con los datos de ejemplo', async ({ page }) => {
  for (const titulo of ['Ventas y margen, últimos 28 días', 'Qué día vendes más', 'Ventas por categoría', 'Rentabilidad por plato', 'Previsión: cuánto preparar']) {
    await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
  }
  await expect(page.getByText(/NaN|undefined/)).toHaveCount(0);
});

test('el chat responde a una pregunta sugerida con datos reales, sin IA', async ({ page }) => {
  await page.getByRole('button', { name: '¿Qué platos se venden más?' }).click();
  const respuesta = page.getByRole('region', { name: 'Pregunta por tus ventas' });
  await expect(respuesta).toContainText(/€|unidades|ventas/i, { timeout: 10_000 });
  await expect(respuesta).not.toContainText(/error|undefined/i);
});

test('el borrador de correo se redacta con plantilla cuando no hay IA', async ({ page }) => {
  await page.getByLabel('Qué quieres decir').fill('Pedir al proveedor 10 kilos de tomates para el viernes');
  await page.getByRole('button', { name: 'Redactar' }).click();
  await expect(page.getByText(/tomates/i).first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/undefined/)).toHaveCount(0);
});
