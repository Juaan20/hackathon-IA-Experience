import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DB_FILE: ':memory:',
      IA_API_KEY: '',
      LIMITE_IA_POR_MINUTO: '1000',
      // Etapa 8: los tests hacen muchas peticiones desde la misma IP; los de límites los bajan ellos mismos.
      LIMITE_PEDIDOS_POR_MINUTO: '100000',
      LIMITE_LLAMADAS_POR_MINUTO: '100000',
      LIMITE_FALLOS_CLAVE_POR_MINUTO: '100000',
      LIMITE_LOGIN_EMAIL_POR_MINUTO: '100000',
      CORREO_PROVEEDOR: '',
      CORREO_API_KEY: '',
      CORREO_REMITENTE: '',
      CORREO_DESTINATARIOS_PERMITIDOS: '',
      LIMITE_CORREOS_POR_MINUTO: '100000',
      LIMITE_CORREOS_POR_DIA: '100000',
    },
  },
});
