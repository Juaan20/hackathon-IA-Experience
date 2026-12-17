// El dueño cambia la carta y el cliente lo ve al momento (front dueño → back → front cliente).
import { expect, test } from '@playwright/test';
import { abrirMesa } from './ayuda.js';

test('marcar un plato como agotado lo bloquea en la carta del cliente, y volver a activarlo lo libera', async ({ page, request, context }) => {
  const editor = await context.newPage();
  await editor.goto('/dueno/carta');
  const interruptor = editor.getByRole('button', { name: 'Agotado: Gildas' });
  await expect(interruptor).toHaveAttribute('aria-pressed', 'false');
  await interruptor.click();
  await expect(interruptor).toHaveAttribute('aria-pressed', 'true');

  await abrirMesa(page, request, 12);
  await expect(page.getByRole('button', { name: /^Gildas/ })).toBeDisabled();

  // Se deja la carta como estaba para el resto de pruebas.
  await interruptor.click();
  await expect(interruptor).toHaveAttribute('aria-pressed', 'false');
  await page.reload(); // la app recuerda la respuesta sobre alergias: no vuelve a preguntar
  await expect(page.getByRole('button', { name: /^Gildas/ })).toBeEnabled();
});
