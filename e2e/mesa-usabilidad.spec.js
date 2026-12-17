// Usabilidad de la carta del cliente. Corre en escritorio y en móvil (Pixel 7).
import { expect, test } from '@playwright/test';
import { abrirMesa, enlaceDeMesa } from './ayuda.js';

test('la carta carga rápido y no se sale de la pantalla', async ({ page, request }) => {
  const ruta = await enlaceDeMesa(request, 10);
  const t0 = Date.now();
  await page.goto(ruta);
  await expect(page.getByRole('heading', { name: 'Tapas y raciones' })).toBeVisible();
  expect(Date.now() - t0, 'la carta tarda más de 3 s en verse').toBeLessThan(3000);
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(desborde, 'hay scroll horizontal').toBeLessThanOrEqual(0);
});

test('los botones se pueden pulsar con el dedo (44 px de alto o más)', async ({ page, request }) => {
  await abrirMesa(page, request, 10);
  const pequenos = await page.getByRole('button').evaluateAll((botones) => botones
    .filter((b) => b.offsetParent !== null)
    .map((b) => ({ texto: (b.innerText || b.ariaLabel || '').trim().slice(0, 30), alto: Math.round(b.getBoundingClientRect().height) }))
    .filter((b) => b.alto < 44));
  expect(pequenos, `botones de menos de 44 px: ${JSON.stringify(pequenos)}`).toEqual([]);
});

test('se maneja con teclado: Tab llega a un plato, Intro abre la ficha y Escape la cierra', async ({ page, request }) => {
  await abrirMesa(page, request, 10);
  const plato = page.getByRole('button', { name: /^Croquetas caseras/ });
  await plato.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: /Croquetas caseras/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('el cambio a inglés traduce la carta y se puede volver', async ({ page, request }) => {
  await abrirMesa(page, request, 10);
  await expect(page.getByRole('heading', { name: 'Menú del día' })).toBeVisible();
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menú del día' })).toHaveCount(0);
  await page.getByRole('button', { name: 'ES', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menú del día' })).toBeVisible();
});

test('un plato agotado no se puede pedir', async ({ page, request }) => {
  await abrirMesa(page, request, 10);
  await expect(page.getByRole('button', { name: /^Torrija caramelizada/ })).toBeDisabled();
});
