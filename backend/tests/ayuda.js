import request from 'supertest';
import { crearApp } from '../src/app.js';
import { sembrar } from '../src/seed.js';

export const CLAVE = 'cocina1234';
export const app = crearApp();
export { sembrar };

export const crear = (lineas, extra = {}) =>
  request(app).post('/api/pedidos').send({ mesa: 4, alergenos_marcados: [], lineas, ...extra });
export const linea = (plato_id, nota = '') => ({ plato_id, cantidad: 1, nota });
export const confirmar = (codigo, acepta_avisos = true) =>
  request(app).post(`/api/pedidos/${codigo}/confirmar`).send({ acepta_avisos });
export const cocina = () => request(app).get('/api/cocina/pedidos').set('X-Usuario', 'cocina').set('X-Clave', CLAVE);
export const visto = (codigo) => request(app).post(`/api/cocina/pedidos/${codigo}/aviso-visto`).set('X-Usuario', 'cocina').set('X-Clave', CLAVE);
export const pasarA = (codigo, estado) =>
  request(app).patch(`/api/cocina/pedidos/${codigo}`).set('X-Usuario', 'cocina').set('X-Clave', CLAVE).send({ estado });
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
