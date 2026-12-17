// Reiniciar demo desde Ajustes: solo en desarrollo/demo y para el restaurante de prueba, con sesión de dueño.
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, entrarDemo, otraIp, cookieDe } = await import('./ayuda.js');

let cookie;
const dueno = (metodo, ruta, c = cookie) => request(app)[metodo](ruta).set('X-Forwarded-For', otraIp()).set('Cookie', c);

const conEntorno = async (cambios, fn) => {
  const previos = Object.fromEntries(Object.keys(cambios).map((k) => [k, process.env[k]]));
  Object.assign(process.env, cambios);
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(previos)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
};

beforeEach(async () => {
  sembrar();
  cookie = await entrarDemo();
});

describe('reiniciar demo para el dueño', () => {
  it('la Cuenta lo anuncia solo para el restaurante de prueba en desarrollo/demo', async () => {
    expect((await dueno('get', '/api/cuenta')).body.demo_reinicio).toBe(true);

    const res = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
      .send({ email: `otra${otraIp()}@ejemplo.test`, password: 'contrasena-segura', restaurante: 'Casa Otra', mesas: 4 });
    const otra = cookieDe(res);
    expect((await dueno('get', '/api/cuenta', otra)).body.demo_reinicio).toBe(false);

    await conEntorno({ NODE_ENV: 'production' }, async () => {
      expect((await dueno('get', '/api/cuenta')).body.demo_reinicio).toBe(false);
    });
  });

  it('pide sesión y confirmación, y recarga El Somarda sin tocar la cuenta ni los puestos', async () => {
    expect((await request(app).post('/api/dueno/demo/reiniciar').send({ confirmar: true })).status).toBe(401);
    expect((await dueno('post', '/api/dueno/demo/reiniciar').send({})).status).toBe(400);

    const res = await dueno('post', '/api/dueno/demo/reiniciar').send({ confirmar: true });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });

    const carta = (await request(app).get('/api/carta')).body;
    expect(carta.restaurante).toBe('El Somarda');
    expect(carta.platos.length).toBeGreaterThanOrEqual(33);

    const cuenta = await dueno('get', '/api/cuenta');
    expect(cuenta.status).toBe(200);
    expect(cuenta.body.restaurante.id).toBe('lacomanda');
    expect(cuenta.body.demo_reinicio).toBe(true);
    expect((await dueno('get', '/api/dueno/puestos')).body.puestos.length).toBeGreaterThan(0);
  });

  it('un dueño de otro restaurante no puede usarlo (404)', async () => {
    const res = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
      .send({ email: `otra${otraIp()}@ejemplo.test`, password: 'contrasena-segura', restaurante: 'Casa Otra', mesas: 4 });
    const otra = cookieDe(res);
    expect((await dueno('post', '/api/dueno/demo/reiniciar', otra).send({ confirmar: true })).status).toBe(404);
  });

  it('en producción no existe salvo PERMITIR_REINICIO_DEMO=1', async () => {
    await conEntorno({ NODE_ENV: 'production', PERMITIR_REINICIO_DEMO: '' }, async () => {
      expect((await dueno('post', '/api/dueno/demo/reiniciar').send({ confirmar: true })).status).toBe(404);
    });
    await conEntorno({ NODE_ENV: 'production', PERMITIR_REINICIO_DEMO: '1' }, async () => {
      expect((await dueno('post', '/api/dueno/demo/reiniciar').send({ confirmar: true })).status).toBe(200);
    });
  });
});
