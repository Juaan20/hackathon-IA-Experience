// F25: cuenta de la mesa y cobro ligero.
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, crear, linea, enviar, entrarDemo, otraIp, cookieDe, sesionDe } = await import('./ayuda.js');

let cookie;
const dueno = (metodo, ruta) => request(app)[metodo](ruta).set('Cookie', cookie);
const cuentas = async () => (await dueno('get', '/api/dueno/cuentas')).body.cuentas;
const cuenta = async (mesa) => (await dueno('get', `/api/dueno/mesas/${mesa}/cuenta`)).body;
const cobrar = (mesa, metodo) => dueno('post', `/api/dueno/mesas/${mesa}/cobrar`).send({ metodo });

beforeEach(async () => {
  sembrar();
  cookie = await entrarDemo();
});

describe('cuenta de la mesa', () => {
  it('sin sesión del dueño da 401', async () => {
    expect((await request(app).get('/api/dueno/cuentas')).status).toBe(401);
    expect((await request(app).post('/api/dueno/mesas/2/cobrar').send({ metodo: 'efectivo' })).status).toBe(401);
  });

  it('el seed deja abiertas las mesas de hoy que no están cobradas (1, 3, 5 y 6 ya pagaron)', async () => {
    expect((await cuentas()).map((c) => c.mesa)).toEqual([2, 7, 8, 9, 10, 11, 12]);
    expect(await cuentas()).toContainEqual(expect.objectContaining({ mesa: 7, rondas: 1, sin_servir: 1 }));
    expect(await cuenta(1)).toMatchObject({ mesa: 1, rondas: 0, lineas: [], total_centimos: 0 });
  });

  it('agrupa por plato, separa el IVA del 10 % y cuenta las rondas sin servir', async () => {
    const c = await cuenta(2);
    expect(c).toMatchObject({ mesa: 2, rondas: 1, sin_servir: 1 });
    expect(c.lineas).toHaveLength(1);
    expect(c.lineas[0]).toMatchObject({ plato_id: 19, cantidad: 2 });
    expect(c.lineas[0].importe_centimos).toBe(2 * c.lineas[0].precio_centimos);
    expect(c.total_centimos).toBe(c.lineas[0].importe_centimos);
    expect(c.base_centimos).toBe(Math.round(c.total_centimos / 1.1));
    expect(c.base_centimos + c.iva_centimos).toBe(c.total_centimos);
  });

  it('suma varias rondas en una línea por plato; el borrador no entra', async () => {
    await enviar([linea(19)]);
    await enviar([linea(19), linea(10)]);
    await crear([linea(1)]); // borrador sin confirmar
    const c = await cuenta(4);
    expect(c.rondas).toBe(2);
    expect(c.lineas.map((l) => [l.plato_id, l.cantidad])).toEqual([[19, 2], [10, 1]]);
  });

  it('cobrar cierra la cuenta, devuelve el ticket y el panel lo suma; repetirlo da 409', async () => {
    const antes = (await dueno('get', '/api/panel')).body.hoy.cobros;
    const abierta = await cuenta(9);
    const res = await cobrar(9, 'tarjeta');
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ mesa: 9, metodo: 'tarjeta', total_centimos: abierta.total_centimos, lineas: abierta.lineas });
    expect(res.body.id).toEqual(expect.any(Number));

    expect((await cuentas()).map((c) => c.mesa)).not.toContain(9);
    expect((await cuenta(9)).total_centimos).toBe(0);
    expect((await cobrar(9, 'tarjeta')).body.codigo).toBe('cuenta_vacia');

    const despues = (await dueno('get', '/api/panel')).body.hoy.cobros;
    expect(despues.cobrado_centimos).toBe(antes.cobrado_centimos + abierta.total_centimos);
    expect(despues.pendiente_centimos).toBe(antes.pendiente_centimos - abierta.total_centimos);
    expect(despues.mesas_abiertas).toBe(antes.mesas_abiertas - 1);
  });

  it('un pedido nuevo después de cobrar abre otra cuenta', async () => {
    await cobrar(8, 'efectivo');
    const { body } = await request(app).post('/api/pedidos').set('X-Sesion', sesionDe(8)).send({ mesa: 8, alergenos_marcados: [], lineas: [linea(10)] });
    await request(app).post(`/api/pedidos/${body.codigo}/confirmar`).send({ acepta_avisos: true });
    expect(await cuenta(8)).toMatchObject({ rondas: 1, lineas: [expect.objectContaining({ plato_id: 10, cantidad: 1 })] });
  });

  it('valida el método y la mesa', async () => {
    expect((await cobrar(2, 'bizum')).status).toBe(400);
    expect((await cobrar(99, 'efectivo')).body.codigo).toBe('mesa_no_existe');
    expect((await dueno('get', '/api/dueno/mesas/0/cuenta')).body.codigo).toBe('mesa_no_existe');
  });

  it('cada dueño solo ve las cuentas de su restaurante', async () => {
    const registro = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
      .send({ email: 'otra@ejemplo.test', password: 'contrasena-segura', restaurante: 'Otra', mesas: 12 });
    cookie = cookieDe(registro);
    expect(await cuentas()).toEqual([]);
    expect((await cobrar(9, 'efectivo')).body.codigo).toBe('cuenta_vacia');
  });
});
