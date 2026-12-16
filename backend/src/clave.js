// Clave compartida de cocina y panel (cabecera X-Clave).
import { createHash, timingSafeEqual } from 'node:crypto';
import { ErrorApi } from './app.js';
import { clavePersonal } from './cuenta.js';

export { clavePersonal };

const huella = (texto) => createHash('sha256').update(texto).digest();

export function exigirClave(req, res, next) {
  if (!timingSafeEqual(huella(req.get('X-Clave') ?? ''), huella(clavePersonal()))) {
    throw new ErrorApi(401, 'clave_incorrecta', 'La clave no es correcta.');
  }
  next();
}
