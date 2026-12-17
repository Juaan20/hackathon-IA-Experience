// Casos límite que pueden romper la demo: dos móviles a la vez, recargar a mitad y modo oscuro.
import { expect, test } from '@playwright/test';
import { abrirCocina, abrirMesa, anadirPlato, comandaDe, SESION_DUENO } from './ayuda.js';

test('dos móviles de la misma mesa envían a la vez y cocina recibe las dos rondas', async ({ browser, request, context }) => {
  const moviles = await Promise.all([1, 2].map(() => browser.newContext({ storageState: SESION_DUENO })));
  const [a, b] = await Promise.all(moviles.map((m) => m.newPage()));
  await abrirMesa(a, request, 17);
  await abrirMesa(b, request, 17);
  await anadirPlato(a, 'Tortilla de patata');
  await anadirPlato(b, 'Patatas bravas');
  for (const p of [a, b]) await p.getByRole('button', { name: 'Revisar pedido' }).click();
  const respuestas = [a, b].map((p) => p.waitForResponse((r) => r.url().includes('/confirmar')));
  await Promise.all([a, b].map((p) => p.getByRole('button', { name: /^Enviar/ }).click()));
  for (const r of await Promise.all(respuestas)) expect(r.ok()).toBe(true);

  const cocina = await context.newPage();
  await abrirCocina(cocina);
  await expect(comandaDe(cocina, 17)).toHaveCount(2, { timeout: 10_000 });
  await expect(cocina.getByText('Tortilla de patata').first()).toBeVisible();
  await expect(cocina.getByText('Patatas bravas').first()).toBeVisible();
  await Promise.all(moviles.map((m) => m.close()));
});

test('recargar a mitad del pedido no rompe la mesa y se puede enviar igual', async ({ page, request }) => {
  await abrirMesa(page, request, 15);
  await anadirPlato(page, 'Gildas');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  await page.reload();
  // Tras recargar, o sigue el pedido o hay que volver a añadirlo; en ningún caso sale un error.
  await expect(page.getByText(/error|undefined|NaN/i)).toHaveCount(0);
  if (await page.getByRole('button', { name: 'Revisar pedido' }).count() === 0) await anadirPlato(page, 'Gildas');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  const confirmado = page.waitForResponse((r) => r.url().includes('/confirmar') && r.ok());
  await page.getByRole('button', { name: /^Enviar/ }).click();
  await confirmado;
  await expect(page.getByText(/Recibido/).first()).toBeVisible();
});

test('el modo oscuro se aplica en la mesa y el panel sin textos rotos', async ({ page, request, context }) => {
  await abrirMesa(page, request, 15);
  await page.getByRole('button', { name: 'Modo oscuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await page.waitForTimeout(1000); // la app anima el cambio de colores
  await page.screenshot({ path: 'test-results/oscuro-mesa.png' });
  const panel = await context.newPage();
  await panel.goto('/panel');
  await expect(panel.getByRole('heading', { name: 'Ahora mismo' })).toBeVisible();
  await panel.waitForTimeout(1000);
  await panel.screenshot({ path: 'test-results/oscuro-panel.png' });
  await expect(panel.getByText(/NaN|undefined/)).toHaveCount(0);
});
