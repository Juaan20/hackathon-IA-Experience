// Del pedido del cliente al cobro en el TPV, y de ahí al panel.
import { expect, test } from '@playwright/test';
import { abrirMesa, anadirPlato, CODIGO_TPV } from './ayuda.js';

test('una mesa pide, el camarero cobra en el TPV y la mesa queda libre', async ({ page, request, context }) => {
  await abrirMesa(page, request, 19);
  await anadirPlato(page, 'Tortilla de patata');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  const confirmado = page.waitForResponse((r) => r.url().includes('/confirmar') && r.ok());
  await page.getByRole('button', { name: /^Enviar/ }).click();
  await confirmado;

  const tpv = await context.newPage();
  await tpv.goto('/tpv');
  await tpv.getByRole('textbox', { name: 'Código' }).fill(CODIGO_TPV);
  await tpv.getByRole('button', { name: 'Entrar' }).click();
  // La mesa 19 estaba libre en el seed: ahora aparece con 7,50 € en la cuenta.
  const mesa = tpv.getByRole('button').filter({ hasText: '7,50 €' }).first();
  await expect(mesa).toBeVisible({ timeout: 10_000 });
  await mesa.click();
  await expect(tpv.getByText('Ticket · Mesa 19')).toBeVisible();
  await expect(tpv.getByText('1 × Tortilla de patata')).toBeVisible();
  await tpv.getByRole('button', { name: 'Cobrar en efectivo' }).click();

  // El ticket queda a la vista para imprimirlo, y la mesa deja de contar como abierta en cuanto el TPV se refresca.
  await expect(tpv.getByText(/Cobrado en efectivo/)).toBeVisible();
  await expect(tpv.getByText(/La mesa queda cerrada/)).toBeVisible();
  await expect(tpv.getByRole('button').filter({ hasText: '7,50 €' })).toHaveCount(0, { timeout: 10_000 });
});
