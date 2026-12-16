import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DB_FILE: ':memory:',
      CLAVE_PERSONAL: 'clave-de-prueba',
      IA_API_KEY: '',
    },
  },
});
