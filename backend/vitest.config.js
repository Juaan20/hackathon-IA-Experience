import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DB_FILE: ':memory:',
      CLAVE_PERSONAL: 'clave-de-prueba-123',
      IA_API_KEY: '',
      LIMITE_IA_POR_MINUTO: '1000',
    },
  },
});
