// Etapa 10 (plan 18): sesiones de mesa. El QR solo sirve para unirse a la mesa abierta; cobrar o cerrar la mesa
// deja sin valor los tokens de sesión de los móviles, y 4 horas sin actividad también.
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, CLAVE, CLAVE_TPV, entrarDemo, otraIp, cookieDe, tokenDe, linea, confirmar } = await import('./ayuda.js');
const { db } = await import('../src/db.js');

let cookie;
const dueno = (metodo, ruta, c = cookie) => request(app)[metodo](ruta).set('X-Forwarded-For', otraIp()).set('Cookie', c);
const tpv = (accion, mesa, clave = CLAVE_TPV, base = '/api') =>
  request(app).post(`${base}/tpv/mesas/${mesa}/${accion}`).set('X-Forwarded-For', otraIp()).set('X-Clave', clave);
const unirse = (mesa, token = tokenDe(mesa), base = '/api') =>
  request(app).post(`${base}/mesas/${mesa}/unirse`).set('X-Mesa', token);
const sesionHttp = async (mesa, rid = 'lacomanda') => {
  const res = await unirse(mesa, tokenDe(mesa, rid), `/api/r/${rid}`);
  expect(res.status).toBe(201);
  return res.body.sesion;
};
const pedir = (mesa, sesion, base = '/api') =>
  request(app).post(`${base}/pedidos`).set('X-Sesion', sesion ?? '').send({ mesa, alergenos_marcados: [], lineas: [linea(19)] });
const pedidoMesa = (mesa, sesion, base = '/api') => request(app).get(`${base}/mesas/${mesa}/pedido`).set('X-Sesion', sesion);
const llamar = (mesa, sesion, base = '/api') =>
  request(app).post(`${base}/mesas/${mesa}/llamadas`).set('X-Sesion', sesion).send({ tipo: 'camarero' });
const mesaDeSala = async (n, c = cookie) =>
  (await dueno('get', '/api/dueno/sala', c)).body.zonas.flatMap((z) => z.mesas).find((m) => m.mesa === n);
const sesionesDe = (mesa, rid = 'lacomanda') =>
  db.prepare('SELECT * FROM sesiones_mesa WHERE restaurante_id = ? AND mesa = ? ORDER BY id').all(rid, mesa);
const ponerAutoAbrir = (valor, c = cookie) =>
  dueno('put', '/api/dueno/restaurante', c).send({ nombre: 'La Comanda', mesas: 15, auto_abrir: valor });

// Restaurante B (sin auto_abrir), con su TPV con código. Devuelve lo necesario para usarlo.
async function restauranteB() {
  const res = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
    .send({ email: `b${otraIp()}@ejemplo.test`, password: 'contrasena-segura', restaurante: 'Casa B', mesas: 6 });
  const c = cookieDe(res);
  const rid = res.body.restaurante.id;
  const { body } = await dueno('get', '/api/dueno/puestos', c);
  const puesto = body.puestos.find((p) => p.tipo === 'tpv');
  await dueno('put', `/api/dueno/puestos/${puesto.id}`, c).send({ clave: 'tpv-de-casa-b' });
  return { rid, cookie: c, clave: 'tpv-de-casa-b', cuenta: res.body };
}

beforeEach(async () => {
  sembrar();
  cookie = await entrarDemo();
});

describe('unirse a la mesa', () => {
  it('con la mesa abierta, cada móvil recibe su token de sesión de esa apertura', async () => {
    // Seed: la mesa 2 tiene la cuenta abierta y la sesión abierta.
    const antes = await mesaDeSala(2);
    expect(antes.sesion).toMatchObject({ abierta_por: 'qr', moviles: expect.any(Number) });
    const uno = await unirse(2);
    expect(uno.status).toBe(201);
    expect(uno.body).toEqual({ sesion: expect.any(String), abierta_en: antes.sesion.abierta_en });
    const dos = await unirse(2);
    expect(dos.body.sesion).not.toBe(uno.body.sesion);
    expect((await mesaDeSala(2)).sesion.moviles).toBe(antes.sesion.moviles + 2);
    expect(sesionesDe(2)).toHaveLength(1);
    // Se guarda el hash, nunca el token.
    expect(db.prepare('SELECT 1 FROM tokens_sesion WHERE token_hash = ?').get(uno.body.sesion)).toBeUndefined();
    // Con el token se pide, se mira «La mesa» y se llama al camarero.
    expect((await pedir(2, uno.body.sesion)).status).toBe(201);
    expect((await pedidoMesa(2, dos.body.sesion)).status).toBe(200);
    expect((await llamar(2, dos.body.sesion)).status).toBe(201);
  });

  it('con la mesa cerrada y auto_abrir (La Comanda), el primer escaneo la abre', async () => {
    expect((await mesaDeSala(4)).sesion).toBeNull();
    const res = await unirse(4);
    expect(res.status).toBe(201);
    expect((await mesaDeSala(4)).sesion).toEqual({ abierta_en: res.body.abierta_en, abierta_por: 'qr', moviles: 1 });
    expect((await unirse(4, tokenDe(4), '/api/r/lacomanda')).status).toBe(201);
    expect((await mesaDeSala(4)).sesion.moviles).toBe(2);
    expect(sesionesDe(4)).toHaveLength(1);
  });

  it('con la mesa cerrada y sin auto_abrir, 409 mesa_cerrada hasta que el TPV la abre', async () => {
    expect((await ponerAutoAbrir(false)).body.restaurante.auto_abrir).toBe(false);
    const cerrada = await unirse(4);
    expect(cerrada.status).toBe(409);
    expect(cerrada.body).toEqual({ error: expect.any(String), codigo: 'mesa_cerrada' });
    expect(sesionesDe(4)).toHaveLength(0);
    expect((await tpv('abrir', 4)).status).toBe(201);
    expect((await unirse(4)).status).toBe(201);
    // Una mesa que ya estaba abierta deja unirse igual.
    expect((await unirse(2)).status).toBe(201);
  });

  it('con el token del QR mal, 403 mesa_sin_permiso; una mesa que no existe, 404', async () => {
    expect((await unirse(4, '')).body.codigo).toBe('mesa_sin_permiso');
    expect((await unirse(4, tokenDe(5))).status).toBe(403);
    expect((await unirse(4, 'x'.repeat(22))).status).toBe(403);
    expect(sesionesDe(4)).toHaveLength(0);
    expect((await unirse(99, 'x')).body.codigo).toBe('mesa_no_existe');
    expect((await unirse(0, 'x')).status).toBe(404);
  });
});

describe('abrir y cerrar desde el TPV', () => {
  it('abrir da 201 con la Sesión; repetir da 200 con la misma; exige código de TPV', async () => {
    const res = await tpv('abrir', 4);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), mesa: 4, abierta_en: expect.any(String), abierta_por: 'tpv', moviles: 0 });
    const tpv1 = db.prepare("SELECT id FROM puestos WHERE restaurante_id = 'lacomanda' AND nombre = 'TPV 1'").get();
    expect(sesionesDe(4)[0].puesto_id).toBe(tpv1.id);
    await unirse(4);
    const otra = await tpv('abrir', 4, CLAVE_TPV, '/api/r/lacomanda');
    expect(otra.status).toBe(200);
    expect(otra.body).toEqual({ ...res.body, moviles: 1 });
    expect((await mesaDeSala(4)).sesion).toEqual({ abierta_en: res.body.abierta_en, abierta_por: 'tpv', moviles: 1 });
    expect((await tpv('abrir', 4, CLAVE)).status).toBe(401);
    expect((await tpv('abrir', 99)).body.codigo).toBe('mesa_no_existe');
  });

  it('cerrar deja sin valor los tokens de los móviles; repetir da 200', async () => {
    const sesion = await sesionHttp(4);
    expect((await pedidoMesa(4, sesion)).status).toBe(200);
    const res = await tpv('cerrar', 4);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const pedido = await pedir(4, sesion);
    expect(pedido.status).toBe(403);
    expect(pedido.body).toEqual({ error: 'La mesa se ha cerrado. Escanea el QR para volver a pedir.', codigo: 'sesion_no_valida' });
    expect((await pedidoMesa(4, sesion)).body.codigo).toBe('sesion_no_valida');
    expect((await llamar(4, sesion)).body.codigo).toBe('sesion_no_valida');
    expect((await mesaDeSala(4)).sesion).toBeNull();
    expect((await tpv('cerrar', 4)).body).toEqual({ ok: true });
    // Una mesa que nunca se abrió también se puede «cerrar».
    expect((await tpv('cerrar', 13)).status).toBe(200);
    expect((await tpv('cerrar', 4, CLAVE)).status).toBe(401);
    expect((await tpv('cerrar', 99)).body.codigo).toBe('mesa_no_existe');
    // Para volver a pedir hay que volver a escanear: es otra apertura.
    const nueva = await sesionHttp(4);
    expect((await pedir(4, nueva)).status).toBe(201);
    expect(sesionesDe(4)).toHaveLength(2);
  });

  it('con algo sin cobrar, 409 cuenta_pendiente y la sesión sigue abierta', async () => {
    const sesion = await sesionHttp(2); // seed: la mesa 2 tiene una ronda sin cobrar
    const res = await tpv('cerrar', 2);
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('cuenta_pendiente');
    expect((await pedidoMesa(2, sesion)).status).toBe(200);
    expect((await mesaDeSala(2)).sesion).not.toBeNull();
  });
});

describe('cobrar cierra la mesa', () => {
  it('desde el TPV: los tokens dejan de valer y hay que volver a escanear', async () => {
    const sesion = await sesionHttp(4);
    const { body } = await pedir(4, sesion);
    await confirmar(body.codigo);
    const cobro = await request(app).post('/api/tpv/mesas/4/cobrar').set('X-Clave', CLAVE_TPV).send({ metodo: 'tarjeta' });
    expect(cobro.status).toBe(201);
    expect(sesionesDe(4)[0].cerrada_en).toBe(cobro.body.cobrado_en);
    expect((await pedir(4, sesion)).body.codigo).toBe('sesion_no_valida');
    expect((await pedidoMesa(4, sesion)).status).toBe(403);
    expect((await llamar(4, sesion)).status).toBe(403);
    expect((await mesaDeSala(4)).sesion).toBeNull();
    expect(db.prepare('SELECT COUNT(*) AS n FROM tokens_sesion WHERE sesion_id = ?').get(sesionesDe(4)[0].id).n).toBe(0);
    expect((await pedir(4, await sesionHttp(4))).status).toBe(201);
  });

  it('también cuando cobra el jefe; un cobro que falla (cuenta vacía) no cierra nada', async () => {
    const vacia = await sesionHttp(13);
    expect((await dueno('post', '/api/dueno/mesas/13/cobrar').send({ metodo: 'efectivo' })).body.codigo).toBe('cuenta_vacia');
    expect((await pedidoMesa(13, vacia)).status).toBe(200);

    const sesion = await sesionHttp(2);
    expect((await dueno('post', '/api/dueno/mesas/2/cobrar').send({ metodo: 'efectivo' })).status).toBe(201);
    expect((await pedidoMesa(2, sesion)).body.codigo).toBe('sesion_no_valida');
    // Ya sin nada pendiente, el TPV puede cerrar (y no hay nada que cerrar).
    expect((await tpv('cerrar', 2)).body).toEqual({ ok: true });
  });

  // Un borrador que se quedó sin enviar no se cuela en la mesa ya cobrada ni en la cuenta del grupo siguiente.
  const cuentaTpv = (mesa) => request(app).get(`/api/tpv/mesas/${mesa}/cuenta`).set('X-Clave', CLAVE_TPV);
  const estadoDe = (codigo) => db.prepare('SELECT estado FROM pedidos WHERE codigo = ?').get(codigo).estado;

  it('un borrador no se puede enviar después de cobrar la mesa', async () => {
    const sesion = await sesionHttp(4);
    await confirmar((await pedir(4, sesion)).body.codigo);
    const borrador = (await pedir(4, sesion)).body.codigo;
    expect((await request(app).post('/api/tpv/mesas/4/cobrar').set('X-Clave', CLAVE_TPV).send({ metodo: 'tarjeta' })).status).toBe(201);

    const res = await confirmar(borrador);
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('sesion_no_valida');
    expect(estadoDe(borrador)).toBe('borrador');
    expect((await cuentaTpv(4)).body.rondas).toBe(0);
  });

  it('ni aunque el grupo siguiente ya haya abierto la mesa', async () => {
    const sesion = await sesionHttp(4);
    await confirmar((await pedir(4, sesion)).body.codigo);
    const borrador = (await pedir(4, sesion)).body.codigo;
    await request(app).post('/api/tpv/mesas/4/cobrar').set('X-Clave', CLAVE_TPV).send({ metodo: 'efectivo' });
    const siguiente = await sesionHttp(4);

    expect((await confirmar(borrador)).body.codigo).toBe('sesion_no_valida');
    expect((await cuentaTpv(4)).body.rondas).toBe(0);
    expect((await pedidoMesa(4, siguiente)).body.rondas).toBe(0);
  });

  it('tampoco después de «Cerrar mesa» en el TPV', async () => {
    const borrador = (await pedir(13, await sesionHttp(13))).body.codigo;
    expect((await tpv('cerrar', 13)).body).toEqual({ ok: true });
    expect((await confirmar(borrador)).body.codigo).toBe('sesion_no_valida');
    expect(estadoDe(borrador)).toBe('borrador');
  });
});

describe('caducidad', () => {
  const hace = (ms) => new Date(Date.now() - ms).toISOString();
  const HORA = 3_600_000;

  it('4 horas sin actividad cierran la sesión: el token deja de valer y la sala la ve cerrada', async () => {
    const sesion = await sesionHttp(4);
    const [{ id }] = sesionesDe(4);
    db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE id = ?').run(hace(4 * HORA + 60_000), id);
    expect((await mesaDeSala(4)).sesion).toBeNull();
    expect((await pedir(4, sesion)).body.codigo).toBe('sesion_no_valida');
    expect(sesionesDe(4)[0].cerrada_en).not.toBeNull();
    // Volver a escanear abre otra (auto_abrir).
    const nueva = await sesionHttp(4);
    expect(sesionesDe(4)).toHaveLength(2);
    expect((await pedir(4, nueva)).status).toBe(201);
  });

  it('privacidad: «La mesa» de un grupo nuevo no muestra lo pedido (y sin cobrar) por el grupo anterior', async () => {
    const primera = await sesionHttp(4);
    const { body } = await pedir(4, primera);
    await confirmar(body.codigo);
    expect((await pedidoMesa(4, primera)).body.lineas).toHaveLength(1);
    // El primer grupo se va sin pagar: la sesión caduca y llega otro grupo a la misma mesa el mismo día.
    const [{ id }] = sesionesDe(4);
    db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE id = ?').run(hace(4 * HORA + 60_000), id);
    const segunda = await sesionHttp(4);
    expect(sesionesDe(4)).toHaveLength(2);
    const vista = (await pedidoMesa(4, segunda)).body;
    expect(vista.lineas).toEqual([]);
    expect(vista.total_centimos).toBe(0);
    // Lo que pida el segundo grupo sí lo ve.
    const suyo = await pedir(4, segunda);
    await confirmar(suyo.body.codigo);
    expect((await pedidoMesa(4, segunda)).body.lineas).toHaveLength(1);
  });

  it('pedir y llamar cuentan como actividad; mirar «La mesa» no', async () => {
    const sesion = await sesionHttp(4);
    const [{ id }] = sesionesDe(4);
    const actividad = () => db.prepare('SELECT ultima_actividad FROM sesiones_mesa WHERE id = ?').get(id).ultima_actividad;
    const casi = hace(4 * HORA - 60_000);
    db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE id = ?').run(casi, id);
    expect((await pedidoMesa(4, sesion)).status).toBe(200);
    expect(actividad()).toBe(casi);
    expect((await pedir(4, sesion)).status).toBe(201);
    expect(actividad() > casi).toBe(true);
    db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE id = ?').run(casi, id);
    expect((await llamar(4, sesion)).status).toBe(201);
    expect(actividad() > casi).toBe(true);
  });

  it('una sesión caducada no cuenta como abierta al abrir desde el TPV', async () => {
    await sesionHttp(4);
    db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE mesa = 4').run(hace(5 * HORA));
    const res = await tpv('abrir', 4);
    expect(res.status).toBe(201);
    expect(res.body.moviles).toBe(0);
  });
});

describe('tokens de otra mesa o de otro restaurante', () => {
  it('el token de una mesa no vale en otra', async () => {
    const de4 = await sesionHttp(4);
    expect((await pedir(5, de4)).body.codigo).toBe('sesion_no_valida');
    expect((await pedidoMesa(5, de4)).status).toBe(403);
    expect((await llamar(5, de4)).status).toBe(403);
    expect((await pedir(4, de4)).status).toBe(201);
  });

  it('el de un restaurante no vale en otro, ni con el mismo número de mesa; B no tiene auto_abrir', async () => {
    const b = await restauranteB();
    expect(b.cuenta.restaurante.auto_abrir).toBe(false);
    expect((await unirse(1, tokenDe(1, b.rid), `/api/r/${b.rid}`)).body.codigo).toBe('mesa_cerrada');
    // El TPV de La Comanda no abre mesas de B.
    expect((await tpv('abrir', 1, CLAVE_TPV, `/api/r/${b.rid}`)).status).toBe(401);
    expect((await tpv('abrir', 1, b.clave, `/api/r/${b.rid}`)).body.abierta_por).toBe('tpv');
    const deB = await sesionHttp(1, b.rid);
    const deComanda = await sesionHttp(1);
    expect((await pedidoMesa(1, deB, `/api/r/${b.rid}`)).status).toBe(200);
    expect((await pedidoMesa(1, deComanda, `/api/r/${b.rid}`)).body.codigo).toBe('sesion_no_valida');
    expect((await pedidoMesa(1, deB)).body.codigo).toBe('sesion_no_valida');
    expect((await llamar(1, deB)).status).toBe(403);
    // Cerrar la mesa 1 de B no cierra la mesa 1 de La Comanda.
    expect((await tpv('cerrar', 1, b.clave, `/api/r/${b.rid}`)).body).toEqual({ ok: true });
    expect((await pedidoMesa(1, deB, `/api/r/${b.rid}`)).status).toBe(403);
    expect((await pedidoMesa(1, deComanda)).status).toBe(200);
  });
});

describe('sala y Cuenta', () => {
  it('cada mesa de la sala lleva su sesión (o null) con los móviles unidos, también en el TPV', async () => {
    for (let i = 0; i < 3; i++) await unirse(4);
    const { body } = await request(app).get('/api/tpv/sala').set('X-Clave', CLAVE_TPV);
    const mesas = new Map(body.zonas.flatMap((z) => z.mesas).map((m) => [m.mesa, m]));
    expect(mesas.get(4).sesion).toEqual({ abierta_en: expect.any(String), abierta_por: 'qr', moviles: 3 });
    expect(mesas.get(13).sesion).toBeNull();
    // Seed: las mesas de hoy sin cobrar están abiertas; las cobradas, no.
    for (const n of [2, 7, 8, 9, 10, 11, 12]) expect(mesas.get(n).sesion?.moviles).toBeGreaterThan(0);
    for (const n of [1, 3, 5, 6]) expect(mesas.get(n).sesion).toBeNull();
  });

  it('la Cuenta lleva auto_abrir y PUT /dueno/restaurante lo cambia (booleano)', async () => {
    expect((await dueno('get', '/api/cuenta')).body.restaurante.auto_abrir).toBe(true);
    expect((await ponerAutoAbrir(false)).body.restaurante.auto_abrir).toBe(false);
    expect((await dueno('get', '/api/cuenta')).body.restaurante.auto_abrir).toBe(false);
    const mal = await ponerAutoAbrir('si');
    expect(mal.status).toBe(400);
    expect(mal.body.codigo).toBe('datos_no_validos');
    // Sin auto_abrir en el cuerpo, no cambia.
    const sinCampo = await dueno('put', '/api/dueno/restaurante').send({ nombre: 'La Comanda', mesas: 15 });
    expect(sinCampo.body.restaurante.auto_abrir).toBe(false);
    expect((await ponerAutoAbrir(true)).body.restaurante.auto_abrir).toBe(true);
    expect((await unirse(4)).status).toBe(201);
  });

  it('reiniciar la demo vuelve a dejar auto_abrir activado', async () => {
    await ponerAutoAbrir(false);
    sembrar();
    expect(db.prepare("SELECT auto_abrir FROM restaurantes WHERE id = 'lacomanda'").get().auto_abrir).toBe(1);
  });
});
