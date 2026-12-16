// Cuenta de cocina (cabeceras X-Usuario y X-Clave): la del restaurante de la petición (etapa 5, decisión 18).
import { createHash } from 'node:crypto';
import { ErrorApi } from './app.js';
import { coincide } from './cuenta.js';
import { DEMO, db } from './db.js';

// scrypt tarda decenas de ms y cocina consulta cada 2,5 s: se recuerdan los aciertos.
// La entrada incluye el hash guardado, así que al cambiar la clave deja de valer sola.
const aciertos = new Set();

export function exigirClave(req, res, next) {
  const restaurante = req.restaurante ?? db.prepare('SELECT * FROM restaurantes WHERE id = ?').get(DEMO);
  const usuario = (req.get('X-Usuario') ?? '').trim().toLowerCase();
  const clave = req.get('X-Clave') ?? '';
  const guardado = restaurante?.clave_cocina_hash;
  const entrada = `${guardado}|${createHash('sha256').update(clave).digest('hex')}`;
  const usuarioBien = Boolean(restaurante?.cocina_usuario) && usuario === restaurante.cocina_usuario;
  // Se comprueba la contraseña aunque falle el usuario, para no revelar cuál de los dos es incorrecto.
  const claveBien = Boolean(guardado) && (aciertos.has(entrada) || coincide(clave, guardado));
  if (!usuarioBien || !claveBien) {
    throw new ErrorApi(401, 'clave_incorrecta', 'El usuario o la contraseña de cocina no son correctos.');
  }
  aciertos.add(entrada);
  next();
}
