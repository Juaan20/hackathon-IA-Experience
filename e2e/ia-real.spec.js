// Smoke con la IA real (Groq). Solo corre si se lanza con E2E_IA_API_KEY; en el resto de pruebas la IA está apagada.
// Ejemplo (PowerShell, raíz):  $env:E2E_IA_API_KEY = "..." ; npm run e2e -- ia-real
import { expect, test } from '@playwright/test';
import { abrirMesa, anadirPlato } from './ayuda.js';

test.skip(!process.env.E2E_IA_API_KEY, 'Sin E2E_IA_API_KEY: la IA real no se prueba.');

test('el back declara la IA activa', async ({ request }) => {
  const salud = await (await request.get('/api/salud')).json();
  expect(salud.ia).toBe(true);
});

test('una alergia con palabras que el diccionario no conoce se entiende con la IA real y sigue avisando a cocina', async ({ page, request }) => {
  await abrirMesa(page, request, 20);
  await anadirPlato(page, 'Tortilla de patata', 'mi hija es celíaca y no puede ni rozar el trigo');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  await expect(page.getByText(/gluten/i).first()).toBeVisible({ timeout: 20_000 });
});
