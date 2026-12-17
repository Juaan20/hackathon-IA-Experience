// Etapa 9 (plan 17): puestos de trabajo (TPV y cocina), cada uno con su código, y rutas del TPV.
// Plan 17.4: no hay puesto de barra; la barra se lleva desde el TPV, con su código.
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, CLAVE, CLAVE_TPV, CLAVE_TPV2, entrarDemo, otraIp, cookieDe, sesionDe, crear, linea, confirmar } = await import('./ayuda.js');
const { db, migrarPuestos, quitarPuestosBarra } = await import('../src/db.js');
const { coincide, hashear } = await import('../src/cuenta.js');
const { sembrarSiVacio } = await import('../src/seed.js');

let cookie;
// Cada petición con código sale de otra IP: aquí se falla a propósito y no debe saltar el límite de fallos.
const conCodigo = (metodo, ruta, clave) => request(app)[metodo](ruta).set('X-Forwarded-For', otraIp()).set('X-Clave', clave);
const dueno = (metodo, ruta, c = cookie) => request(app)[metodo](ruta).set('X-Forwarded-For', otraIp()).set('Cookie', c);
const puestoDe = (clave, tipo, base = '/api') => conCodigo('get', `${base}/puesto`, clave).set('X-Puesto-Tipo', tipo);
const puestosDemo = () => db.prepare("SELECT * FROM puestos WHERE restaurante_id = 'lacomanda' ORDER BY id").all();

async function registrar(email) {
  const res = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
    .send({ email, password: 'contrasena-segura', restaurante: 'Casa Ana', mesas: 6 });
  return { cookie: cookieDe(res), rid: res.body.restaurante.id };
}

beforeEach(async () => {
  // Los puestos de la demo vuelven a los del seed en cada test (sembrar() no toca los que ya existen).
  db.exec("DELETE FROM puestos WHERE restaurante_id = 'lacomanda'");
  sembrar();
  cookie = await entrarDemo();
});

describe('seed y migración', () => {
  it('La Comanda tiene TPV 1, TPV 2 y Cocina (sin Barra), cada uno con su código', () => {
    const puestos = puestosDemo();
    expect(puestos.map((p) => [p.tipo, p.nombre])).toEqual([['tpv', 'TPV 1'], ['tpv', 'TPV 2'], ['cocina', 'Cocina']]);
    [CLAVE_TPV, CLAVE_TPV2, CLAVE].forEach((clave, i) => expect(coincide(clave, puestos[i].clave_hash)).toBe(true));
  });

  it('un restaurante con contraseña de cocina y sin puestos: cocina la hereda, el TPV nace sin código y no hay barra', async () => {
    db.prepare("INSERT INTO restaurantes (id, nombre, mesas, clave_cocina_hash, creado_en) VALUES ('viejo001', 'Bar Viejo', 4, ?, '2026-12-01T10:00:00Z')")
      .run(hashear('clave-antigua'));
    migrarPuestos();
    migrarPuestos(); // repetir no duplica
    const puestos = db.prepare("SELECT tipo, nombre, clave_hash FROM puestos WHERE restaurante_id = 'viejo001' ORDER BY id").all();
    expect(puestos.map((p) => [p.tipo, p.nombre])).toEqual([['tpv', 'TPV 1'], ['cocina', 'Cocina']]);
    expect(puestos[0].clave_hash).toBeNull();
    expect((await conCodigo('get', '/api/r/viejo001/cocina/pedidos', 'clave-antigua')).status).toBe(200);
    // La barra solo acepta códigos de TPV: la contraseña de cocina ya no la abre.
    expect((await conCodigo('get', '/api/r/viejo001/barra/pedidos', 'clave-antigua')).status).toBe(401);
    expect((await conCodigo('get', '/api/r/viejo001/tpv/sala', 'clave-antigua')).status).toBe(401);
  });

  it('la base real: tras migrar quedan TPV 1, Cocina y TPV 2, sin Barra', async () => {
    db.exec("DELETE FROM puestos WHERE restaurante_id = 'lacomanda'");
    db.prepare("UPDATE restaurantes SET clave_cocina_hash = ? WHERE id = 'lacomanda'").run(hashear('cocina-del-dueno'));
    migrarPuestos();
    sembrarSiVacio();
    const puestos = puestosDemo();
    expect(puestos.map((p) => [p.tipo, p.nombre])).toEqual([['tpv', 'TPV 1'], ['cocina', 'Cocina'], ['tpv', 'TPV 2']]);
    expect(coincide('cocina-del-dueno', puestos[1].clave_hash)).toBe(true); // la del dueño no se pisa
    expect(coincide(CLAVE_TPV, puestos[0].clave_hash)).toBe(true);
    expect(coincide(CLAVE_TPV2, puestos[2].clave_hash)).toBe(true);
    // Arrancar otra vez no cambia nada.
    sembrarSiVacio();
    expect(puestosDemo()).toEqual(puestos);
  });

  it('una base con puestos de barra los pierde al migrar: sus códigos dejan de valer y sus cobros quedan sin puesto', async () => {
    const { rid } = await registrar('barra-vieja@ejemplo.test');
    const insertar = db.prepare("INSERT INTO puestos (restaurante_id, tipo, nombre, clave_hash, creado_en) VALUES (?, 'barra', 'Barra', ?, '2026-12-01T10:00:00Z')");
    const barraDemo = Number(insertar.run('lacomanda', hashear('barra1234')).lastInsertRowid);
    insertar.run(rid, hashear('barra-de-ana'));
    const { body: cobro } = await conCodigo('post', '/api/tpv/mesas/9/cobrar', CLAVE_TPV).send({ metodo: 'efectivo' });
    db.prepare('UPDATE cobros SET puesto_id = ? WHERE id = ?').run(barraDemo, cobro.id);
    const antes = puestosDemo().filter((p) => p.tipo !== 'barra');

    quitarPuestosBarra();
    quitarPuestosBarra(); // repetir no rompe nada

    expect(db.prepare("SELECT COUNT(*) AS n FROM puestos WHERE tipo = 'barra'").get().n).toBe(0);
    expect(puestosDemo()).toEqual(antes); // TPV 1, TPV 2 y Cocina siguen igual
    expect((await dueno('get', '/api/dueno/puestos')).body.puestos.map((p) => p.tipo)).toEqual(['tpv', 'tpv', 'cocina']);
    expect(db.prepare('SELECT puesto_id FROM cobros WHERE id = ?').get(cobro.id).puesto_id).toBeNull();
    expect((await conCodigo('get', '/api/barra/pedidos', 'barra1234')).status).toBe(401);
    expect((await conCodigo('get', `/api/r/${rid}/barra/pedidos`, 'barra-de-ana')).status).toBe(401);
    expect((await conCodigo('get', '/api/barra/pedidos', CLAVE_TPV)).status).toBe(200);
  });

  it('en producción sin CLAVE_COCINA_DEMO, los códigos de prueba son aleatorios y distintos', async () => {
    const { PUESTOS_PRUEBA } = await import('../src/cuenta.js');
    const antes = { NODE_ENV: process.env.NODE_ENV, CLAVE_COCINA_DEMO: process.env.CLAVE_COCINA_DEMO };
    Object.assign(process.env, { NODE_ENV: 'production', CLAVE_COCINA_DEMO: '' });
    try {
      const claves = PUESTOS_PRUEBA.map((p) => p.clave);
      expect(claves.some((c) => ['tpv1demo', 'tpv2demo', 'cocina1234'].includes(c))).toBe(false);
      expect(new Set(claves).size).toBe(3);
    } finally {
      for (const [k, v] of Object.entries(antes)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
    expect(PUESTOS_PRUEBA.map((p) => [p.tipo, p.nombre, p.clave])).toEqual([
      ['tpv', 'TPV 1', 'tpv1demo'], ['tpv', 'TPV 2', 'tpv2demo'], ['cocina', 'Cocina', 'cocina1234'],
    ]);
  });

  it('un restaurante nuevo nace con TPV 1 y Cocina sin código (sin Barra)', async () => {
    const { cookie: c, rid } = await registrar('nuevo@ejemplo.test');
    const res = await dueno('get', '/api/dueno/puestos', c);
    expect(res.body.puestos).toEqual([
      { id: expect.any(Number), tipo: 'tpv', nombre: 'TPV 1', con_codigo: false, ruta: `/r/${rid}/tpv` },
      { id: expect.any(Number), tipo: 'cocina', nombre: 'Cocina', con_codigo: false, ruta: `/r/${rid}/cocina` },
    ]);
    expect((await dueno('get', '/api/cuenta', c)).body.restaurante.clave_cocina_creada).toBe(false);
  });
});

describe('cada pantalla solo con el código de su tipo', () => {
  it('cocina solo acepta códigos de cocina; TPV y barra, solo los del TPV (plan 17.4)', async () => {
    const rutas = { cocina: '/api/cocina/pedidos', barra: '/api/barra/pedidos', tpv: '/api/tpv/sala' };
    // 'barra1234' era el código del antiguo puesto de barra: ya no abre nada.
    const codigos = { cocina: [CLAVE], tpv: [CLAVE_TPV, CLAVE_TPV2], antiguo: ['barra1234'] };
    const acepta = (ruta, codigo) => ruta === codigo || (ruta === 'barra' && codigo === 'tpv');
    for (const [tipo, ruta] of Object.entries(rutas)) {
      for (const [otro, claves] of Object.entries(codigos)) {
        for (const clave of claves) {
          const res = await conCodigo('get', ruta, clave);
          expect([tipo, clave, res.status]).toEqual([tipo, clave, acepta(tipo, otro) ? 200 : 401]);
          if (!acepta(tipo, otro)) expect(res.body.codigo).toBe('clave_incorrecta');
        }
      }
    }
    expect((await conCodigo('get', '/api/tpv/sala', '')).status).toBe(401);
  });

  it('desde el TPV se lleva la barra: ve sus pedidos, marca el aviso y los pasa a listo', async () => {
    const { body } = await crear([linea(7, 'es alérgica al marisco'), linea(19)]);
    await confirmar(body.codigo);
    expect((await conCodigo('get', '/api/barra/pedidos', CLAVE_TPV)).body.pedidos.map((p) => p.codigo)).toContain(body.codigo);
    expect((await conCodigo('post', `/api/barra/pedidos/${body.codigo}/aviso-visto`, CLAVE_TPV)).status).toBe(200);
    expect((await conCodigo('patch', `/api/barra/pedidos/${body.codigo}`, CLAVE_TPV).send({ estado: 'listo' })).body.estado_barra).toBe('listo');
    // El aviso visto desde el TPV es el de barra: cocina sigue teniendo que ver el suyo.
    expect((await conCodigo('patch', `/api/cocina/pedidos/${body.codigo}`, CLAVE).send({ estado: 'preparando' })).body.codigo).toBe('aviso_sin_ver');
  });

  it('GET /puesto dice qué puesto es, con y sin :rid', async () => {
    expect((await puestoDe(CLAVE_TPV2, 'tpv')).body).toEqual({ id: expect.any(Number), tipo: 'tpv', nombre: 'TPV 2' });
    expect((await puestoDe(CLAVE, 'cocina', '/api/r/lacomanda')).body).toMatchObject({ tipo: 'cocina', nombre: 'Cocina' });
    // No hay puestos de barra: el tipo «barra» no es válido, ni con el código del TPV.
    expect((await puestoDe(CLAVE_TPV, 'barra')).status).toBe(400);
    expect((await puestoDe(CLAVE, 'tpv')).status).toBe(401);
    expect((await conCodigo('get', '/api/puesto', CLAVE)).status).toBe(400); // sin X-Puesto-Tipo
    expect((await puestoDe(CLAVE, 'jefe')).status).toBe(400);
  });

  it('el reinicio de la demo acepta el código de cocina y no el del TPV (que lleva la barra)', async () => {
    expect((await conCodigo('post', '/api/demo/reiniciar', CLAVE_TPV).send({ confirmar: true })).status).toBe(401);
    expect((await conCodigo('post', '/api/demo/reiniciar', CLAVE).send({ confirmar: true })).status).toBe(200);
  });

  it('el límite de fallos también vale para el TPV', async () => {
    const anterior = process.env.LIMITE_FALLOS_CLAVE_POR_MINUTO;
    process.env.LIMITE_FALLOS_CLAVE_POR_MINUTO = '2';
    try {
      const ip = otraIp();
      const probar = (clave) => request(app).get('/api/tpv/sala').set('X-Forwarded-For', ip).set('X-Clave', clave);
      expect((await probar('mala-clave')).status).toBe(401);
      expect((await probar(CLAVE)).status).toBe(401); // un código de cocina también es un fallo en el TPV
      expect((await probar(CLAVE_TPV)).body.codigo).toBe('demasiados_intentos');
    } finally {
      process.env.LIMITE_FALLOS_CLAVE_POR_MINUTO = anterior;
    }
  });
});

describe('TPV: sala, cuenta, cobro y alertas', () => {
  it('la sala del TPV es la misma que la del jefe', async () => {
    const tpv = await conCodigo('get', '/api/r/lacomanda/tpv/sala', CLAVE_TPV);
    expect(tpv.status).toBe(200);
    expect(tpv.body).toEqual((await dueno('get', '/api/dueno/sala')).body);
  });

  it('cuenta y cobro: el cobro guarda qué TPV cobró y atiende la petición de cuenta', async () => {
    const cuenta = await conCodigo('get', '/api/tpv/mesas/9/cuenta', CLAVE_TPV2);
    expect(cuenta.status).toBe(200);
    expect(cuenta.body).toEqual((await dueno('get', '/api/dueno/mesas/9/cuenta')).body);
    expect((await conCodigo('get', '/api/tpv/mesas/99/cuenta', CLAVE_TPV2)).body.codigo).toBe('mesa_no_existe');

    const cobro = await conCodigo('post', '/api/tpv/mesas/9/cobrar', CLAVE_TPV2).send({ metodo: 'tarjeta' });
    expect(cobro.status).toBe(201);
    const tpv2 = puestosDemo().find((p) => p.nombre === 'TPV 2');
    expect(cobro.body).toMatchObject({ metodo: 'tarjeta', mesa: 9, total_centimos: cuenta.body.total_centimos, puesto: { id: tpv2.id, nombre: 'TPV 2' } });
    expect(db.prepare('SELECT puesto_id FROM cobros WHERE id = ?').get(cobro.body.id).puesto_id).toBe(tpv2.id);
    const sala = (await conCodigo('get', '/api/tpv/sala', CLAVE_TPV)).body;
    expect(sala.zonas.flatMap((z) => z.mesas).find((m) => m.mesa === 9).llamadas).toEqual([]);

    // Repetir da 409 y un método raro, 400, como el del jefe.
    expect((await conCodigo('post', '/api/tpv/mesas/9/cobrar', CLAVE_TPV).send({ metodo: 'tarjeta' })).body.codigo).toBe('cuenta_vacia');
    expect((await conCodigo('post', '/api/tpv/mesas/2/cobrar', CLAVE_TPV).send({ metodo: 'bizum' })).status).toBe(400);
    // Lo que cobra el jefe queda sin puesto.
    const delJefe = await dueno('post', '/api/dueno/mesas/2/cobrar').send({ metodo: 'efectivo' });
    expect(delJefe.body.puesto).toBeNull();
    expect(db.prepare('SELECT puesto_id FROM cobros WHERE id = ?').get(delJefe.body.id).puesto_id).toBeNull();
  });

  it('atiende las llamadas de los clientes', async () => {
    const { body: llamada } = await request(app).post('/api/mesas/4/llamadas').set('X-Sesion', sesionDe(4)).send({ tipo: 'camarero' });
    const atender = (id, clave = CLAVE_TPV) => conCodigo('patch', `/api/tpv/llamadas/${id}/atender`, clave);
    expect((await atender(llamada.id, CLAVE)).status).toBe(401);
    expect((await atender(llamada.id)).body).toEqual({ ok: true });
    expect((await atender(llamada.id)).status).toBe(200);
    expect((await atender(999999)).body.codigo).toBe('llamada_no_existe');
    expect(db.prepare('SELECT atendida_en FROM llamadas WHERE id = ?').get(llamada.id).atendida_en).not.toBeNull();
  });
});

describe('puestos del dueño', () => {
  it('sin sesión, 401', async () => {
    expect((await request(app).get('/api/dueno/puestos')).status).toBe(401);
    expect((await request(app).post('/api/dueno/puestos').send({ tipo: 'tpv', nombre: 'TPV 3' })).status).toBe(401);
  });

  it('crea un TPV con su código, que entra; sin código no entra nadie', async () => {
    const res = await dueno('post', '/api/dueno/puestos').send({ tipo: 'tpv', nombre: '  TPV 3  ', clave: 'tpv3-terraza' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), tipo: 'tpv', nombre: 'TPV 3', con_codigo: true, ruta: '/r/lacomanda/tpv' });
    expect((await puestoDe('tpv3-terraza', 'tpv')).body).toEqual({ id: res.body.id, tipo: 'tpv', nombre: 'TPV 3' });
    const sinCodigo = await dueno('post', '/api/dueno/puestos').send({ tipo: 'tpv', nombre: 'TPV terraza' });
    expect(sinCodigo.body.con_codigo).toBe(false);
    // Plan 17.4: ya no se crean puestos de barra.
    const barra = await dueno('post', '/api/dueno/puestos').send({ tipo: 'barra', nombre: 'Barra terraza', clave: 'barra-terraza-1' });
    expect([barra.status, barra.body.codigo]).toEqual([400, 'datos_no_validos']);
    expect((await dueno('get', '/api/dueno/puestos')).body.puestos.map((p) => p.nombre))
      .toEqual(['TPV 1', 'TPV 2', 'TPV 3', 'TPV terraza', 'Cocina']);
    expect(JSON.stringify((await dueno('get', '/api/dueno/puestos')).body)).not.toContain('hash');
  });

  it('valida tipo, nombre y código', async () => {
    const crear = (cuerpo) => dueno('post', '/api/dueno/puestos').send(cuerpo);
    for (const cuerpo of [
      { tipo: 'jefe', nombre: 'Jefe' }, { nombre: 'Sin tipo' }, { tipo: 'tpv' }, { tipo: 'tpv', nombre: '   ' },
      { tipo: 'tpv', nombre: 'x'.repeat(31) }, { tipo: 'tpv', nombre: 'Corto', clave: '1234567' },
      { tipo: 'tpv', nombre: 'Largo', clave: 'x'.repeat(101) }, { tipo: 'tpv', nombre: 'Número', clave: 12345678 },
    ]) {
      const res = await crear(cuerpo);
      expect([cuerpo, res.status, res.body.codigo]).toEqual([cuerpo, 400, 'datos_no_validos']);
    }
    const { id } = puestosDemo()[0];
    expect((await dueno('put', `/api/dueno/puestos/${id}`).send({})).status).toBe(400);
    expect((await dueno('put', `/api/dueno/puestos/${id}`).send({ clave: 'corta' })).status).toBe(400);
    expect((await dueno('put', '/api/dueno/puestos/abc').send({ nombre: 'X' })).status).toBe(400);
  });

  it('el código no puede repetir el de otro puesto del restaurante (de cualquier tipo)', async () => {
    const crear = (clave) => dueno('post', '/api/dueno/puestos').send({ tipo: 'tpv', nombre: 'TPV 3', clave });
    for (const clave of [CLAVE, CLAVE_TPV, CLAVE_TPV2]) expect((await crear(clave)).body.codigo).toBe('clave_repetida');
    const [tpv1, tpv2] = puestosDemo();
    expect((await dueno('put', `/api/dueno/puestos/${tpv2.id}`).send({ clave: CLAVE_TPV })).status).toBe(409);
    // Poner a un puesto su mismo código no es repetir.
    expect((await dueno('put', `/api/dueno/puestos/${tpv1.id}`).send({ clave: CLAVE_TPV })).status).toBe(200);
    // La compatibilidad de cocina tampoco puede usar el código de un TPV.
    expect((await dueno('put', '/api/dueno/clave-cocina').send({ clave: CLAVE_TPV2 })).body.codigo).toBe('clave_repetida');
  });

  it('cambiar el código echa al puesto: el anterior deja de valer al momento', async () => {
    const { id } = puestosDemo().find((p) => p.nombre === 'TPV 2');
    // La barra se lleva desde el TPV: el código queda en la caché de aciertos de las dos pantallas.
    expect((await conCodigo('get', '/api/tpv/sala', CLAVE_TPV2)).status).toBe(200);
    expect((await conCodigo('get', '/api/barra/pedidos', CLAVE_TPV2)).status).toBe(200);
    const res = await dueno('put', `/api/dueno/puestos/${id}`).send({ nombre: 'TPV barra', clave: 'tpv-nuevo-22' });
    expect(res.body).toMatchObject({ id, tipo: 'tpv', nombre: 'TPV barra', con_codigo: true });
    expect((await conCodigo('get', '/api/tpv/sala', CLAVE_TPV2)).status).toBe(401);
    expect((await conCodigo('get', '/api/barra/pedidos', CLAVE_TPV2)).status).toBe(401);
    expect((await conCodigo('get', '/api/tpv/sala', 'tpv-nuevo-22')).status).toBe(200);
    expect((await conCodigo('get', '/api/barra/pedidos', 'tpv-nuevo-22')).status).toBe(200);
    // Solo el nombre: el código sigue.
    await dueno('put', `/api/dueno/puestos/${id}`).send({ nombre: 'TPV 2' });
    expect((await conCodigo('get', '/api/barra/pedidos', 'tpv-nuevo-22')).status).toBe(200);
  });

  it('borra un puesto (su código deja de valer) pero no el último de su tipo', async () => {
    const [tpv1, tpv2, cocina] = puestosDemo();
    expect((await dueno('delete', `/api/dueno/puestos/${tpv2.id}`)).body).toEqual({ ok: true });
    expect((await conCodigo('get', '/api/tpv/sala', CLAVE_TPV2)).status).toBe(401);
    for (const p of [tpv1, cocina]) {
      const res = await dueno('delete', `/api/dueno/puestos/${p.id}`);
      expect([p.tipo, res.status, res.body.codigo]).toEqual([p.tipo, 409, 'ultimo_puesto']);
    }
    expect((await dueno('delete', `/api/dueno/puestos/${tpv2.id}`)).body.codigo).toBe('puesto_no_existe');
  });

  it('un cobro de un TPV borrado se queda sin puesto', async () => {
    const tpv2 = puestosDemo()[1];
    const { body } = await conCodigo('post', '/api/tpv/mesas/9/cobrar', CLAVE_TPV2).send({ metodo: 'efectivo' });
    await dueno('delete', `/api/dueno/puestos/${tpv2.id}`);
    expect(db.prepare('SELECT puesto_id FROM cobros WHERE id = ?').get(body.id).puesto_id).toBeNull();
  });

  it('PUT /clave-cocina cambia el código de todos los puestos de cocina y clave_cocina_creada lo refleja', async () => {
    const otra = await dueno('post', '/api/dueno/puestos').send({ tipo: 'cocina', nombre: 'Cocina 2', clave: 'cocina-dos-22' });
    expect((await dueno('put', '/api/dueno/clave-cocina').send({ clave: 'cocina-comun-1' })).body).toEqual({ ok: true });
    expect((await conCodigo('get', '/api/cocina/pedidos', CLAVE)).status).toBe(401);
    expect((await conCodigo('get', '/api/cocina/pedidos', 'cocina-dos-22')).status).toBe(401);
    expect((await puestoDe('cocina-comun-1', 'cocina')).body.tipo).toBe('cocina');
    expect(coincide('cocina-comun-1', db.prepare('SELECT clave_hash FROM puestos WHERE id = ?').get(otra.body.id).clave_hash)).toBe(true);
    expect((await dueno('get', '/api/cuenta')).body.restaurante.clave_cocina_creada).toBe(true);
  });
});

describe('aislamiento entre restaurantes', () => {
  it('ni los códigos ni los puestos ni las llamadas se cruzan', async () => {
    const { cookie: c, rid } = await registrar('ana@ejemplo.test');
    const [tpvB] = (await dueno('get', '/api/dueno/puestos', c)).body.puestos;
    // B puede usar un código que ya usa La Comanda: solo se compara dentro del restaurante.
    expect((await dueno('put', `/api/dueno/puestos/${tpvB.id}`, c).send({ clave: CLAVE_TPV })).status).toBe(200);
    await dueno('put', `/api/dueno/puestos/${tpvB.id}`, c).send({ clave: 'tpv-de-ana-1' });

    expect((await conCodigo('get', `/api/r/${rid}/tpv/sala`, 'tpv-de-ana-1')).status).toBe(200);
    expect((await conCodigo('get', `/api/r/${rid}/tpv/sala`, CLAVE_TPV)).status).toBe(401);
    expect((await conCodigo('get', '/api/r/lacomanda/tpv/sala', 'tpv-de-ana-1')).status).toBe(401);
    expect((await conCodigo('get', `/api/r/${rid}/tpv/mesas/9/cuenta`, 'tpv-de-ana-1')).body.codigo).toBe('mesa_no_existe');

    // Las llamadas de La Comanda no existen para el TPV de B.
    const { body: llamada } = await request(app).post('/api/mesas/3/llamadas').set('X-Sesion', sesionDe(3)).send({ tipo: 'camarero' });
    expect((await conCodigo('patch', `/api/r/${rid}/tpv/llamadas/${llamada.id}/atender`, 'tpv-de-ana-1')).body.codigo).toBe('llamada_no_existe');

    // B no ve, cambia ni borra los puestos de La Comanda.
    const ajeno = puestosDemo()[1];
    expect((await dueno('get', '/api/dueno/puestos', c)).body.puestos.some((p) => p.id === ajeno.id)).toBe(false);
    expect((await dueno('put', `/api/dueno/puestos/${ajeno.id}`, c).send({ nombre: 'Mío' })).body.codigo).toBe('puesto_no_existe');
    expect((await dueno('delete', `/api/dueno/puestos/${ajeno.id}`, c)).status).toBe(404);
    expect(puestosDemo()[1].nombre).toBe('TPV 2');
  });
});
