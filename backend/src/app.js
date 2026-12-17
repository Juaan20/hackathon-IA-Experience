import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import asistente from './routes/asistente.js';
import carta from './routes/carta.js';
import cocina from './routes/cocina.js';
import cuenta from './routes/cuenta.js';
import demo from './routes/demo.js';
import dueno from './routes/dueno.js';
import mesa from './routes/mesa.js';
import panel from './routes/panel.js';
import pedidos from './routes/pedidos.js';
import tpv from './routes/tpv.js';
import { cargarRestaurante, restauranteDemo } from './restaurantes.js';
import { duenoDeSesion } from './cuenta.js';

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

// Etapa 8 (plan 15): cabeceras de seguridad en todas las respuestas.
// La CSP solo se aplica a lo que sirve el backend (la web compilada); en desarrollo la web la sirve Vite.
const CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // index.html carga Archivo y Gochi Hand
  "script-src 'self'",
  "connect-src 'self'",
  "font-src 'self' data: https://fonts.gstatic.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function cabecerasSeguras(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer', // el token de la mesa va en la URL: que no salga a otras webs
    'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  if (!req.path.startsWith('/api/')) res.set('Content-Security-Policy', CSP);
  if (process.env.NODE_ENV === 'production') res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
}

// Defensa CSRF además de SameSite=Lax: lo que cambia datos no se acepta desde otra web.
// Sin cabecera Origin (curl, tests, apps) se deja pasar: sin cookies de otro sitio no hay CSRF posible.
function mismoOrigen(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origen = req.get('Origin');
  if (!origen) return next();
  let host = null;
  try {
    host = new URL(origen).host;
  } catch {
    // Origin mal formado: no es el nuestro
  }
  const permitidos = [req.get('Host'), process.env.PUBLIC_URL && new URL(process.env.PUBLIC_URL).host].filter(Boolean);
  if (!host || !permitidos.includes(host)) {
    return next(new ErrorApi(403, 'origen_no_permitido', 'Esta petición no viene de la web del restaurante.'));
  }
  next();
}

// Las fotos (1,5 MB) solo se leen si hay sesión de dueño: sin ella no se gasta memoria en el cuerpo.
const fotosConSesion = [
  (req, res, next) => {
    duenoDeSesion(req);
    next();
  },
  express.json({ limit: '1.5mb' }),
];

export function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cabecerasSeguras);
  app.use('/api', mismoOrigen);
  // Etapa 7: las fotos de los platos y su sugerencia viajan en base64 (plan 14). El resto, 20 kB.
  app.use('/api/dueno/platos', ...fotosConSesion);
  app.use('/api/dueno/restaurante/logo', ...fotosConSesion);
  app.use(express.json({ limit: '20kb' }));
  // Etapa 5: las rutas públicas y de cocina, con restaurante en /api/r/:rid y sin él (= demo) en /api.
  app.use('/api/r/:rid', cargarRestaurante, carta, asistente, pedidos, cocina, tpv, mesa);
  app.use('/api', cuenta, dueno, panel);
  app.use('/api', restauranteDemo, carta, asistente, pedidos, cocina, tpv, mesa, demo);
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
