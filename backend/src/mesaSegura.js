// Etapa 8 (plan 15): token secreto de cada mesa. Sin él no se puede pedir, ver «La mesa» ni llamar al camarero.
// token = HMAC-SHA256(secreto del restaurante, "mesa:<n>") en base64url, 22 caracteres (unos 130 bits).
// No cambia mientras el dueño no regenere los QR: un QR impreso sigue valiendo (decisión 18).
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { ErrorApi } from './app.js';
import { db } from './db.js';

const nuevoSecreto = () => randomBytes(32).toString('base64url');

/** Secreto del restaurante; si aún no tiene (restaurantes de antes de la etapa 8), se crea en ese momento. */
function secretoDe(restauranteId) {
  const fila = db.prepare('SELECT secreto_mesas FROM restaurantes WHERE id = ?').get(restauranteId);
  if (fila?.secreto_mesas) return fila.secreto_mesas;
  db.prepare('UPDATE restaurantes SET secreto_mesas = ? WHERE id = ? AND secreto_mesas IS NULL').run(nuevoSecreto(), restauranteId);
  return db.prepare('SELECT secreto_mesas FROM restaurantes WHERE id = ?').get(restauranteId).secreto_mesas;
}

export function tokenMesa(restauranteId, mesa) {
  return createHmac('sha256', secretoDe(restauranteId)).update(`mesa:${mesa}`).digest('base64url').slice(0, 22);
}

const sinPermiso = () => new ErrorApi(403, 'mesa_sin_permiso', 'Escanea el QR de tu mesa para pedir desde aquí.');

/**
 * Comprueba la cabecera X-Mesa contra el token de esa mesa del restaurante de la ruta.
 * Comparación en tiempo constante. Una mesa que no existe se deja pasar aquí para que la ruta dé su 404 de siempre.
 */
export function exigirMesa(req, mesa) {
  if (!Number.isInteger(mesa) || mesa < 1 || mesa > req.restaurante.mesas) return;
  const recibido = Buffer.from(String(req.get('X-Mesa') ?? ''));
  const esperado = Buffer.from(tokenMesa(req.restaurante.id, mesa));
  if (recibido.length !== esperado.length || !timingSafeEqual(recibido, esperado)) throw sinPermiso();
}

/** Ruta (sin dominio) que abre la mesa, con su token. Es lo que lleva el QR. */
export const rutaMesa = (restauranteId, mesa) => `/r/${restauranteId}/mesa/${mesa}?k=${tokenMesa(restauranteId, mesa)}`;

export const enlacesMesas = (restaurante) =>
  Array.from({ length: restaurante.mesas }, (_, i) => ({ mesa: i + 1, ruta: rutaMesa(restaurante.id, i + 1) }));

/** Secreto nuevo: todos los QR anteriores dejan de valer. */
export function regenerarQr(restauranteId) {
  db.prepare('UPDATE restaurantes SET secreto_mesas = ? WHERE id = ?').run(nuevoSecreto(), restauranteId);
}
