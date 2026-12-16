import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DB_FILE: ':memory:',
      IA_API_KEY: '',
      LIMITE_IA_POR_MINUTO: '1000',
    },
  },
});
