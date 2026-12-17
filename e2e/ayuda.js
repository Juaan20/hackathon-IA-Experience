// Utilidades comunes de los E2E. La base va en memoria y se comparte entre specs (1 worker):
// cada spec usa sus propias mesas para no pisarse.
export const DUENO = { email: 'tecnara.grupo04@gmail.com', password: '1234' };
export const CODIGO_COCINA = 'cocina1234';
export const CODIGO_TPV = 'tpv1demo';

/** Sesión del dueño guardada por global-setup.js (login único). */
export const SESION_DUENO = 'e2e/.auth/dueno.json';
export const SIN_SESION = { cookies: [], origins: [] };

/** Enlace del QR de una mesa (con su token), como lo imprimiría el dueño. Usa la sesión guardada. */
export async function enlaceDeMesa(request, mesa) {
  const { mesas } = await (await request.get('/api/dueno/mesas/enlaces')).json();
  return mesas.find((m) => m.mesa === mesa).ruta;
}

/** Abre la mesa con su QR y deja el móvil listo para pedir sin marcar alergias. */
export async function abrirMesa(page, request, mesa) {
  await page.goto(await enlaceDeMesa(request, mesa));
  await page.getByRole('button', { name: 'No, ninguna' }).click();
}

/** Añade un plato (con nota opcional) desde la carta abierta. */
export async function anadirPlato(page, nombre, nota = '') {
  await page.getByRole('button', { name: new RegExp(`^${nombre}`) }).click();
  if (nota) await page.getByRole('textbox', { name: 'Nota para cocina' }).fill(nota);
  await page.getByRole('button', { name: 'Añadir', exact: true }).click();
}

/** Entra en cocina con su código y deja `comandaDe` para localizar la comanda de una mesa. */
export async function abrirCocina(page) {
  await page.goto('/cocina');
  await page.getByRole('textbox', { name: 'Código' }).fill(CODIGO_COCINA);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('heading', { name: /^Cocina/ }).waitFor();
}
export const comandaDe = (page, mesa) => page.getByRole('article', { name: `Mesa ${mesa}`, exact: true });
