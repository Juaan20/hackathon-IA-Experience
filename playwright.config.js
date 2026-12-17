// E2E: un solo servidor (el back sirve frontend/dist), base en memoria y sin clave de IA.
// Antes: npm run build --prefix frontend. Ejecutar: npm run e2e (desde la raíz).
import { defineConfig, devices } from '@playwright/test';

const PUERTO = 3100;
const sinLimites = Object.fromEntries(
  ['LIMITE_PEDIDOS_POR_MINUTO', 'LIMITE_LLAMADAS_POR_MINUTO', 'LIMITE_FALLOS_CLAVE_POR_MINUTO', 'LIMITE_LOGIN_EMAIL_POR_MINUTO', 'LIMITE_IA_POR_MINUTO']
    .map((k) => [k, '100000']),
);

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PUERTO}`, locale: 'es-ES', storageState: 'e2e/.auth/dueno.json', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] }, testMatch: /mesa.*\.spec\.js/ },
  ],
  webServer: {
    command: 'node backend/src/index.js',
    url: `http://localhost:${PUERTO}/api/salud`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { PORT: String(PUERTO), DB_FILE: ':memory:', IA_API_KEY: process.env.E2E_IA_API_KEY ?? '', ...sinLimites },
  },
});
