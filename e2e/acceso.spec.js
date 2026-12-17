// Quién puede entrar a qué, y qué ve cuando se equivoca.
import { expect, test } from '@playwright/test';
import { DUENO, enlaceDeMesa, SIN_SESION } from './ayuda.js';

test.describe('dueño', () => {
  test.use({ storageState: SIN_SESION }); // estos tests hacen su propio login; el cierre de sesión no debe tumbar la sesión compartida
  test('con la contraseña mal se queda en el login y se le explica', async ({ page }) => {
    await page.goto('/entrar');
    await page.getByRole('textbox', { name: 'Email' }).fill(DUENO.email);
    await page.getByRole('textbox', { name: 'Contraseña' }).fill('contraseña-mala');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).not.toHaveURL(/panel/);
  });

  test('con la cuenta de prueba llega al panel y puede cerrar sesión', async ({ page }) => {
    await page.goto('/entrar');
    await page.getByRole('textbox', { name: 'Email' }).fill(DUENO.email);
    await page.getByRole('textbox', { name: 'Contraseña' }).fill(DUENO.password);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/\/panel/);
    await expect(page.getByRole('heading', { name: 'Ahora mismo' })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Entra en tu restaurante' })).toBeVisible();
    // Sin sesión, el panel ya no se abre.
    await page.goto('/panel');
    await expect(page.getByRole('heading', { name: 'Ahora mismo' })).toHaveCount(0);
  });
});

test.describe('puestos de trabajo', () => {
  test.use({ storageState: SIN_SESION });
  for (const [ruta, titulo] of [['/cocina', 'Acceso de cocina'], ['/tpv', 'Acceso del TPV']]) {
    test(`${ruta} con un código equivocado no deja pasar`, async ({ page }) => {
      await page.goto(ruta);
      await page.getByRole('textbox', { name: 'Código' }).fill('codigo-equivocado');
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
      await expect(page.getByRole('alert')).toBeVisible();
    });
  }
});

test.describe('cliente en la mesa', () => {
  test('sin el QR ve la carta pero no puede pedir', async ({ page }) => {
    await page.goto('/mesa/6');
    await expect(page.getByText(/escanea el QR de tu mesa/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tapas y raciones' })).toBeVisible();
  });

  test('con un token inventado el servidor rechaza el pedido (403)', async ({ request }) => {
    const sesion = await request.post('/api/r/lacomanda/mesas/6/unirse', { headers: { 'X-Mesa': 'token-inventado' }, data: {} });
    expect(sesion.status()).toBe(403);
    const pedido = await request.post('/api/r/lacomanda/pedidos', {
      headers: { 'X-Mesa': 'token-inventado' }, data: { mesa: 6, alergenos_marcados: [], lineas: [{ plato_id: 1, cantidad: 1, nota: '' }] },
    });
    expect([401, 403]).toContain(pedido.status());
  });

  test('el token de una mesa no vale para otra', async ({ request, page }) => {
    const ruta = await enlaceDeMesa(request, 7);
    const token = new URL(ruta, 'http://x').searchParams.get('k');
    const res = await page.request.post('/api/r/lacomanda/mesas/8/unirse', { headers: { 'X-Mesa': token }, data: {} });
    expect(res.status()).toBe(403);
  });
});
