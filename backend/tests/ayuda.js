import request from 'supertest';
import { crearApp } from '../src/app.js';
import { tokenMesa } from '../src/mesaSegura.js';
import { leerRestaurante } from '../src/restaurantes.js';
import { abrirMesa, unirse } from '../src/sesionesMesa.js';
import { sembrar } from '../src/seed.js';

export const CLAVE = 'cocina1234';
// Etapa 9: cada puesto con su código. Plan 17.4: no hay puesto de barra; la barra se lleva con el código del TPV.
export const CLAVE_TPV = 'tpv1demo';
export const CLAVE_TPV2 = 'tpv2demo';
export const app = crearApp();
export { sembrar };

// Etapa 8: token de la mesa, como el que lleva el QR (cabecera X-Mesa). Por defecto, del restaurante de prueba.
export const tokenDe = (mesa, rid = 'lacomanda') => tokenMesa(rid, mesa);

/**
 * Etapa 10: token de sesión de la mesa (cabecera X-Sesion), como el que recibe el móvil al escanear el QR.
 * Se une con el token del QR; si la mesa está cerrada y el restaurante no tiene auto_abrir, antes la abre el TPV.
 * Síncrono, para poder usarlo dentro de `crear` sin cambiar cómo se encadenan las peticiones.
 */
export function sesionDe(mesa, rid = 'lacomanda') {
  const restaurante = leerRestaurante(rid);
  // Una mesa que no existe no tiene sesión: la ruta dará su error de siempre (404 o 400).
  if (!Number.isInteger(mesa) || mesa < 1 || mesa > restaurante.mesas) return 'mesa-sin-sesion';
  const req = { restaurante, get: (cabecera) => (cabecera === 'X-Mesa' ? tokenDe(mesa, rid) : undefined) };
  try {
    return unirse(req, mesa).sesion;
  } catch (error) {
    if (error.codigo !== 'mesa_cerrada') throw error;
    abrirMesa(restaurante, mesa, { por: 'tpv' });
    return unirse(req, mesa).sesion;
  }
}
// Cada pedido, desde un móvil unido a su mesa.
export const crear = (lineas, extra = {}) =>
  request(app).post('/api/pedidos').set('X-Sesion', sesionDe(extra.mesa ?? 4))
    .send({ mesa: 4, alergenos_marcados: [], lineas, ...extra });
export const linea = (plato_id, nota = '') => ({ plato_id, cantidad: 1, nota });
export const confirmar = (codigo, acepta_avisos = true) =>
  request(app).post(`/api/pedidos/${codigo}/confirmar`).send({ acepta_avisos });
export const cocina = () => request(app).get('/api/cocina/pedidos').set('X-Clave', CLAVE);
export const visto = (codigo) => request(app).post(`/api/cocina/pedidos/${codigo}/aviso-visto`).set('X-Clave', CLAVE);
export const pasarA = (codigo, estado) =>
  request(app).patch(`/api/cocina/pedidos/${codigo}`).set('X-Clave', CLAVE).send({ estado });
export const enviar = async (lineas, extra) => {
  const { body } = await crear(lineas, extra);
  await confirmar(body.codigo);
  return body.codigo;
};

// Etapa 5: cookie de sesión del dueño de la demo. Cada llamada usa otra IP, para no gastar el límite de intentos.
let ipDePrueba = 0;
export const otraIp = () => `10.0.${Math.floor(++ipDePrueba / 250)}.${ipDePrueba % 250}`;
export const cookieDe = (respuesta) => respuesta.headers['set-cookie'][0].split(';')[0];
export async function entrarDemo() {
  const res = await request(app).post('/api/cuenta/entrar').set('X-Forwarded-For', otraIp())
    .send({ email: 'tecnara.grupo04@gmail.com', password: '1234' });
  return cookieDe(res);
}
