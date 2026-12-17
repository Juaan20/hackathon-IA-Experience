// Recorrido principal de la demo, de punta a punta: móvil del cliente → API → IA/diccionario → cocina → vuelta al cliente.
import { expect, test } from '@playwright/test';
import { abrirCocina, abrirMesa, anadirPlato, comandaDe } from './ayuda.js';

test('una alergia escrita a mano llega a cocina como aviso y el cliente ve avanzar su ronda', async ({ page, request, context }) => {
  // 1. Cliente: escanea el QR de la mesa 18 y pide croquetas con una nota con alergia.
  await abrirMesa(page, request, 18);
  await anadirPlato(page, 'Croquetas caseras', 'sin cebolla, soy alérgico a las gambas');
  await page.getByRole('button', { name: 'Revisar pedido' }).click();

  // La app entiende la nota antes de enviar: el cambio y la alergia salen separados.
  await expect(page.getByText('sin cebolla', { exact: true })).toBeVisible();
  await expect(page.getByText('crustáceos').first()).toBeVisible();
  const confirmado = page.waitForResponse((r) => r.url().includes('/confirmar') && r.ok());
  await page.getByRole('button', { name: 'Enviar con aviso a cocina' }).click();
  await confirmado; // «Recibido» ya está en pantalla antes de confirmar: esperamos al servidor, no al texto.

  // 2. Cocina: la comanda llega con el aviso de alergia y se puede llevar hasta «Servido».
  const cocina = await context.newPage();
  await abrirCocina(cocina);
  const comanda = comandaDe(cocina, 18);
  await expect(comanda).toBeVisible({ timeout: 10_000 });
  await expect(comanda).toContainText('Aviso de alergia');
  await expect(comanda).toContainText('crustáceos');
  await comanda.getByRole('button', { name: 'Aviso visto' }).click();
  await comanda.getByRole('button', { name: 'Empezar a preparar' }).click();
  await comandaDe(cocina, 18).getByRole('button', { name: 'Listo' }).click();
  await comandaDe(cocina, 18).getByRole('button', { name: 'Servido' }).click();

  // 3. Cliente: su pantalla se actualiza sola (consulta cada pocos segundos) y puede pedir otra ronda.
  await expect(page.getByRole('button', { name: 'Pedir otra ronda' })).toBeVisible();
  await expect(page.getByText(/Servido/).first()).toBeVisible({ timeout: 15_000 });
});
