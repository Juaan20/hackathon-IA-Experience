// Clave compartida de cocina y panel (cabecera X-Clave).
import { createHash, timingSafeEqual } from 'node:crypto';
import { ErrorApi } from './app.js';

export function clavePersonal() {
  const clave = process.env.CLAVE_PERSONAL;
  if (process.env.NODE_ENV === 'production') {
    if (!clave || clave.length < 12) throw new Error('CLAVE_PERSONAL es obligatoria y de 12 caracteres o más.');
    return clave;
  }
  return clave || 'cocina-local';
}

const huella = (texto) => createHash('sha256').update(texto).digest();

export function exigirClave(req, res, next) {
  if (!timingSafeEqual(huella(req.get('X-Clave') ?? ''), huella(clavePersonal()))) {
    throw new ErrorApi(401, 'clave_incorrecta', 'La clave no es correcta.');
  }
  next();
}
