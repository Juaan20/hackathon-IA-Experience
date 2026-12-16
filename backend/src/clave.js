// Clave de cocina (cabecera X-Clave): la del restaurante de la petición (etapa 5, decisión 18).
import { createHash } from 'node:crypto';
import { ErrorApi } from './app.js';
import { clavePersonal, coincide } from './cuenta.js';
import { DEMO, db } from './db.js';

export { clavePersonal };

// scrypt tarda decenas de ms y cocina consulta cada 2,5 s: se recuerdan los aciertos.
// La entrada incluye el hash guardado, así que al cambiar la clave deja de valer sola.
const aciertos = new Set();

export function exigirClave(req, res, next) {
  const restaurante = req.restaurante ?? db.prepare('SELECT * FROM restaurantes WHERE id = ?').get(DEMO);
  const clave = req.get('X-Clave') ?? '';
  const guardado = restaurante?.clave_cocina_hash;
  const entrada = `${guardado}|${createHash('sha256').update(clave).digest('hex')}`;
  if (!guardado || !(aciertos.has(entrada) || coincide(clave, guardado))) {
    throw new ErrorApi(401, 'clave_incorrecta', 'La clave no es correcta.');
  }
  aciertos.add(entrada);
  next();
}
