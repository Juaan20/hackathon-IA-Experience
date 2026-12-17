// Un solo login para toda la batería: el servidor limita el login a 5 por minuto e IP.
import { mkdirSync } from 'node:fs';
import { request } from '@playwright/test';
import { DUENO, SESION_DUENO } from './ayuda.js';

export default async function globalSetup(config) {
  const contexto = await request.newContext({ baseURL: config.projects[0].use.baseURL });
  const res = await contexto.post('/api/cuenta/entrar', { data: DUENO });
  if (!res.ok()) throw new Error(`No se pudo iniciar la sesión del dueño de prueba: ${res.status()}`);
  mkdirSync('e2e/.auth', { recursive: true });
  await contexto.storageState({ path: SESION_DUENO });
  await contexto.dispose();
}
