// Acceso de los puestos (cabecera X-Clave). Etapa 9 (plan 17.3): cada pantalla solo acepta los códigos de su tipo:
// cocina los de cocina, barra los de barra y TPV los de TPV. No hay usuario: el puesto es el dispositivo.
import { ErrorApi } from './app.js';
import { DEMO, db } from './db.js';
import { TIPOS_PUESTO, identificarPuesto } from './puestos.js';

const restauranteDe = (req) => req.restaurante ?? db.prepare('SELECT * FROM restaurantes WHERE id = ?').get(DEMO);

/** Middleware: exige el código de un puesto de `tipo` y deja en req.puesto `{id, tipo, nombre}`. */
export const exigirPuesto = (tipo) => async (req, res, next) => {
  req.puesto = await identificarPuesto(req, restauranteDe(req), tipo);
  next();
};

/** Como exigirPuesto, pero el tipo llega en la cabecera X-Puesto-Tipo (GET /puesto). */
export async function exigirPuestoDeCabecera(req, res, next) {
  const tipo = req.get('X-Puesto-Tipo');
  if (!TIPOS_PUESTO.includes(tipo)) {
    throw new ErrorApi(400, 'datos_no_validos', 'Indica el tipo de puesto (tpv o cocina) en X-Puesto-Tipo.');
  }
  return exigirPuesto(tipo)(req, res, next);
}

/** Compatibilidad: la contraseña de cocina de siempre es el código de un puesto de cocina. */
export const exigirClave = exigirPuesto('cocina');
