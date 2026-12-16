import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import asistente from './routes/asistente.js';
import carta from './routes/carta.js';
import cocina from './routes/cocina.js';
import cuenta from './routes/cuenta.js';
import demo from './routes/demo.js';
import dueno from './routes/dueno.js';
import panel from './routes/panel.js';
import pedidos from './routes/pedidos.js';
import { cargarRestaurante, restauranteDemo } from './restaurantes.js';

// Error con código de la API. El manejador global lo convierte en { error, codigo }.
export class ErrorApi extends Error {
  constructor(status, codigo, mensaje) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
  }
}

export const datosNoValidos = (mensaje) => new ErrorApi(400, 'datos_no_validos', mensaje);

export function cuerpoObjeto(cuerpo) {
  if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    throw datosNoValidos('Faltan los datos de la petición.');
  }
  return cuerpo;
}

function manejarError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ErrorApi) return res.status(error.status).json({ error: error.message, codigo: error.codigo });
  if (error.status >= 400 && error.status < 500) {
    return res.status(400).json({ error: 'Los datos enviados no son válidos.', codigo: 'datos_no_validos' });
  }
  console.error(error.stack);
  res.status(500).json({ error: 'Algo ha fallado. Inténtalo de nuevo.', codigo: 'error_interno' });
}

export function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20kb' }));
  // Etapa 5: las rutas públicas y de cocina, con restaurante en /api/r/:rid y sin él (= demo) en /api.
  app.use('/api/r/:rid', cargarRestaurante, carta, asistente, pedidos, cocina);
  app.use('/api', cuenta, dueno, panel);
  app.use('/api', restauranteDemo, carta, asistente, pedidos, cocina, demo);
  app.use('/api', () => {
    throw new ErrorApi(404, 'ruta_no_encontrada', 'Esa ruta no existe.');
  });

  const web = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
  if (existsSync(web)) {
    app.use(express.static(web));
    app.get('/{*splat}', (req, res) => res.sendFile('index.html', { root: web }));
  }

  app.use(manejarError);
  return app;
}
