// El guion de la demo de docs/pitch.md, paso a paso, con los datos de El Somarda.
// Usa la mesa 14 (libre en la demo y sin usar en otros specs); en el pitch es la 12, pero el flujo es el mismo.
import { expect, test } from '@playwright/test';
import { abrirCocina, abrirMesa, anadirPlato, comandaDe } from './ayuda.js';

const MESA = 14;

test('guion del pitch: aviso de marisco, cocina pide otro plato, la alergia se recuerda y el panel suma solo lo servido', async ({ page, request, context }) => {
  // 0:10 · Croquetas con la nota de la demo: el cambio y la alergia salen separados, con lo que indica la ficha.
  await abrirMesa(page, request, MESA);
  await anadirPlato(page, 'Croquetas caseras de jamón', 'sin cebolla, es alérgica al marisco');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  await expect(page.getByText('sin cebolla', { exact: true })).toBeVisible();
  await expect(page.getByText('crustáceos').first()).toBeVisible();
  await expect(page.getByText('moluscos').first()).toBeVisible();
  await expect(page.getByText(/La ficha indica/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Recordar para las próximas rondas' }).click();
  await expect(page.getByText(/Mis alergias: 2/).first()).toBeVisible();

  // Preparación: la demo trae la mesa 4 con un aviso sin ver, que iría delante. Se marca como visto antes de enviar.
  const cocina = await context.newPage();
  await abrirCocina(cocina);
  await comandaDe(cocina, 4).getByRole('button', { name: 'Aviso visto' }).click();

  // 0:45 · Enviar con aviso: en cocina entra la primera y no se puede empezar sin «Aviso visto».
  const confirmado = page.waitForResponse((r) => r.url().includes('/confirmar') && r.ok());
  await page.getByRole('button', { name: 'Enviar con aviso a cocina' }).click();
  await confirmado;
  const comanda = comandaDe(cocina, MESA);
  await expect(comanda).toBeVisible({ timeout: 10_000 });
  await expect(cocina.getByRole('article').first()).toHaveAccessibleName(`Mesa ${MESA}`);
  await expect(comanda.getByRole('button', { name: 'Empezar a preparar' })).toBeDisabled();

  // 0:55 · Aviso visto y «Pedir otro plato»: el móvil cambia solo y la comanda desaparece de cocina.
  await comanda.getByRole('button', { name: 'Aviso visto' }).click();
  await comandaDe(cocina, MESA).getByRole('button', { name: 'Pedir otro plato' }).click();
  await expect(comandaDe(cocina, MESA)).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByText('Cocina te pide que elijas otro plato. Esta ronda no se preparará.')).toBeVisible({ timeout: 15_000 });

  // 1:15 · Pollo al chilindrón sin nota: no hace falta repetir la alergia y cocina la sigue viendo.
  await page.getByRole('button', { name: 'Volver a la carta' }).click();
  await anadirPlato(page, 'Pollo al chilindrón');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  const segunda = page.waitForResponse((r) => r.url().includes('/confirmar') && r.ok());
  await page.getByRole('button', { name: 'Enviar pedido', exact: true }).click();
  await segunda;
  const pollo = comandaDe(cocina, MESA);
  await expect(pollo).toBeVisible({ timeout: 10_000 });
  await expect(pollo).toContainText('Alergias declaradas: crustáceos, moluscos. La ficha no las indica en estos platos');
  await pollo.getByRole('button', { name: 'Empezar a preparar' }).click();
  await expect(page.getByText(/En preparación/).first()).toBeVisible({ timeout: 15_000 });

  // 1:45 · Asistente (en la carta: antes hay que pulsar «Pedir otra ronda»).
  // Las migas no tienen la ficha revisada → «No consta, pregunta en cocina».
  await page.getByRole('button', { name: 'Pedir otra ronda' }).click();
  await page.getByRole('textbox', { name: 'Tu pregunta' }).fill('¿Las migas llevan frutos secos?');
  await page.getByRole('button', { name: 'Preguntar' }).click();
  await expect(page.locator('#asistente').getByText(/No consta, pregunta en cocina/)).toBeVisible({ timeout: 10_000 });

  // 2:30 · Panel: la última venta es el pollo de esta mesa con su margen; las croquetas anuladas no suman.
  const panel = await context.newPage();
  await panel.goto('/panel');
  const ultima = panel.getByText(new RegExp(`Mesa ${MESA} · .*Pollo al chilindrón`)).first();
  await expect(ultima).toBeVisible({ timeout: 10_000 });
  await expect(ultima).toContainText('+9,18 €');
  const { hoy } = await (await request.get('/api/panel')).json();
  expect(hoy.ultimas.filter((v) => v.mesa === MESA).map((v) => v.resumen)).toEqual(['Pollo al chilindrón']);
});
