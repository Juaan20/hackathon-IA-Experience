// Etapa 5: cuenta, sesión, clave de cocina, editor, aislamiento, QR y alias de demo (T16-T23).
import supertest from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, CLAVE, cookieDe, otraIp, tokenDe, sesionDe } = await import('./ayuda.js');
const { db } = await import('../src/db.js');
const QRCode = (await import('qrcode')).default;

// El SVG llega como Buffer; el QR esperado se genera con la misma librería y la URL de la decisión 18.
const svg = async (ruta) => (await supertest(app).get(ruta).buffer(true)).body.toString();
const qrDe = (url) => QRCode.toString(url, { type: 'svg' });

// Cada petición sale de una IP distinta salvo que el test la fije: el límite de intentos es por IP.
const api = (metodo, ruta, ip = otraIp()) => supertest(app)[metodo](ruta).set('X-Forwarded-For', ip);

async function registrar(email = 'ana@ejemplo.test', extra = {}) {
  const res = await api('post', '/api/cuenta/registro')
    .send({ email, password: 'contrasena-segura', restaurante: 'Casa Ana', mesas: 5, ...extra });
  return { res, cookie: res.status === 201 ? cookieDe(res) : null, rid: res.body.restaurante?.id };
}
const comoDueno = (cookie, metodo, ruta) => api(metodo, ruta).set('Cookie', cookie);
const primeraCategoria = async (cookie) => (await comoDueno(cookie, 'get', '/api/dueno/carta')).body.categorias[0].id;
const ARROZ_NEGRO = (categoria_id) => ({
  nombre: 'Arroz negro', categoria_id, precio_centimos: 1600, coste_centimos: 480, descripcion: 'Con tinta de calamar.',
  ingredientes: [{ nombre: 'arroz', alergenos: [] }, { nombre: 'tinta de calamar', alergenos: ['moluscos'] }],
  trazas: ['crustaceos'], ficha_revisada: true,
});

// Restaurante con cuenta, clave de cocina y un plato. Devuelve lo necesario para usarlo.
async function restauranteCompleto(email) {
  const { cookie, rid } = await registrar(email);
  await comoDueno(cookie, 'put', '/api/dueno/clave-cocina').send({ clave: `cocina-${rid}` });
  const plato = (await comoDueno(cookie, 'post', '/api/dueno/platos').send(ARROZ_NEGRO(await primeraCategoria(cookie)))).body;
  return { cookie, rid, plato, clave: `cocina-${rid}` };
}
const pedir = (rid, plato_id, nota = '') =>
  api('post', `/api/r/${rid}/pedidos`).set('X-Sesion', sesionDe(1, rid)).send({ mesa: 1, alergenos_marcados: [], lineas: [{ plato_id, cantidad: 1, nota }] });

beforeEach(() => {
  for (const tabla of ['lineas', 'pedidos', 'cobros', 'llamadas', 'sesiones_mesa', 'puestos', 'ingredientes', 'platos', 'categorias', 'sesiones', 'duenos', 'restaurantes']) {
    db.exec(`DELETE FROM ${tabla}`);
  }
  sembrar();
});

describe('T16: registro, login y sesión', () => {
  it('registro da 201, cookie HttpOnly, id de 8 caracteres y 4 categorías', async () => {
    const { res, cookie } = await registrar();
    expect(res.status).toBe(201);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    expect(res.headers['set-cookie'][0]).toMatch(/SameSite=Lax/i);
    expect(res.body).toEqual({
      email: 'ana@ejemplo.test',
      demo_reinicio: false,
      correo_envio: false,
      restaurante: {
        id: expect.stringMatching(/^[a-z0-9]{8}$/), nombre: 'Casa Ana', mesas: 5, clave_cocina_creada: false,
        color: 'azul', lema: '', zonas: [{ nombre: 'Sala', desde: 1, hasta: 5 }], auto_abrir: false, logo: null,
      },
    });
    const cuenta = await comoDueno(cookie, 'get', '/api/cuenta');
    expect(cuenta.body).toEqual(res.body);
    expect((await comoDueno(cookie, 'get', '/api/dueno/carta')).body.categorias.map((c) => c.nombre))
      .toEqual(['Entrantes', 'Principales', 'Postres', 'Bebidas']);
  });

  it('email repetido, también en mayúsculas, da 409', async () => {
    await registrar();
    const { res } = await registrar('ANA@ejemplo.test ');
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('email_ya_registrado');
  });

  it('valida email, contraseña, nombre y mesas', async () => {
    for (const malo of [{ email: 'sin-arroba' }, { password: 'corta' }, { restaurante: '' }, { mesas: 0 }, { mesas: 101 }]) {
      const { res } = await registrar('otra@ejemplo.test', malo);
      expect(res.status).toBe(400);
    }
  });

  it('contraseña incorrecta y email inexistente dan el mismo 401; la contraseña no se guarda en claro', async () => {
    await registrar();
    const mal = await api('post', '/api/cuenta/entrar').send({ email: 'ana@ejemplo.test', password: 'otra-contrasena' });
    const nadie = await api('post', '/api/cuenta/entrar').send({ email: 'nadie@ejemplo.test', password: 'contrasena-segura' });
    expect([mal.status, nadie.status]).toEqual([401, 401]);
    expect(mal.body).toEqual(nadie.body);
    expect(mal.body.codigo).toBe('credenciales_incorrectas');
    expect(db.prepare("SELECT password_hash FROM duenos WHERE email = 'ana@ejemplo.test'").get().password_hash)
      .not.toContain('contrasena-segura');
  });

  it('entrar da otra sesión válida y salir la invalida', async () => {
    await registrar();
    const res = await api('post', '/api/cuenta/entrar').send({ email: 'Ana@Ejemplo.test', password: 'contrasena-segura' });
    expect(res.status).toBe(200);
    const cookie = cookieDe(res);
    expect((await comoDueno(cookie, 'post', '/api/cuenta/salir')).body).toEqual({ ok: true });
    const despues = await comoDueno(cookie, 'get', '/api/cuenta');
    expect(despues.status).toBe(401);
    expect(despues.body.codigo).toBe('sesion_no_valida');
  });

  it('sin cookie o con una inventada da 401 sesion_no_valida', async () => {
    expect((await api('get', '/api/cuenta')).body.codigo).toBe('sesion_no_valida');
    expect((await api('get', '/api/dueno/carta').set('Cookie', 'sesion=inventada')).status).toBe(401);
  });
});

describe('T17: límite de intentos', () => {
  it('el sexto intento en un minuto desde la misma IP da 429', async () => {
    const ip = '192.0.2.77';
    const estados = [];
    for (let i = 0; i < 6; i++) {
      estados.push((await api('post', '/api/cuenta/entrar', ip).send({ email: 'x@ejemplo.test', password: 'loquesea123' })).status);
    }
    expect(estados).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe('T18: aislamiento entre restaurantes', () => {
  it('A no ve, edita ni pide platos de B; su cocina no ve ni cambia pedidos de B; su panel no suma ventas de B', async () => {
    const a = await restauranteCompleto('a@ejemplo.test');
    const b = await restauranteCompleto('b@ejemplo.test');

    expect((await api('get', `/api/r/${a.rid}/carta`)).body.platos.map((p) => p.id)).toEqual([a.plato.id]);
    expect((await comoDueno(a.cookie, 'put', `/api/dueno/platos/${b.plato.id}`).send(ARROZ_NEGRO(1))).status).toBe(404);
    expect((await pedir(a.rid, b.plato.id)).body.codigo).toBe('plato_no_existe');

    const deB = (await pedir(b.rid, b.plato.id)).body.codigo;
    await api('post', `/api/pedidos/${deB}/confirmar`).send({ acepta_avisos: true });
    const cocinaA = (metodo, ruta) => api(metodo, `/api/r/${a.rid}${ruta}`).set('X-Clave', a.clave);
    expect((await cocinaA('get', '/cocina/pedidos')).body.pedidos).toEqual([]);
    expect((await cocinaA('patch', `/cocina/pedidos/${deB}`).send({ estado: 'preparando' })).status).toBe(404);
    expect((await api('get', `/api/r/${b.rid}/cocina/pedidos`).set('X-Clave', b.clave)).body.pedidos).toHaveLength(1);

    const panelA = await comoDueno(a.cookie, 'get', '/api/panel');
    expect(panelA.body.hoy.pedidos).toBe(0);
    expect(panelA.body.rentabilidad.platos).toEqual([]);
    expect((await comoDueno(b.cookie, 'get', '/api/panel')).body.hoy.pedidos).toBe(1);
  });

  it('un restaurante que no existe da 404 restaurante_no_existe', async () => {
    const res = await api('get', '/api/r/noexiste/carta');
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('restaurante_no_existe');
  });
});

describe('T19: clave de cocina por restaurante', () => {
  it('sin clave creada da 401; con la nueva vale y la de la demo no sirve en A', async () => {
    const { cookie, rid } = await registrar();
    const cocina = (clave) => api('get', `/api/r/${rid}/cocina/pedidos`).set('X-Clave', clave);
    expect((await cocina('cualquiera')).status).toBe(401);
    expect((await comoDueno(cookie, 'put', '/api/dueno/clave-cocina').send({ clave: 'abc' })).status).toBe(400);
    expect((await comoDueno(cookie, 'put', '/api/dueno/clave-cocina').send({ clave: 'nueva-clave-a' })).status).toBe(200);
    expect((await cocina('nueva-clave-a')).status).toBe(200);
    expect((await cocina(CLAVE)).status).toBe(401);
    expect((await comoDueno(cookie, 'get', '/api/cuenta')).body.restaurante.clave_cocina_creada).toBe(true);
    // La clave de A no abre la cocina de la demo.
    expect((await api('get', '/api/cocina/pedidos').set('X-Clave', 'nueva-clave-a')).status).toBe(401);
  });

  it('al cambiar la clave, la antigua deja de valer', async () => {
    const { cookie, rid, clave } = await restauranteCompleto('c@ejemplo.test');
    const cocina = (c) => api('get', `/api/r/${rid}/cocina/pedidos`).set('X-Clave', c);
    expect((await cocina(clave)).status).toBe(200);
    await comoDueno(cookie, 'put', '/api/dueno/clave-cocina').send({ clave: 'otra-clave-distinta' });
    expect((await cocina(clave)).status).toBe(401);
  });

  it('la cocina solo pide la contraseña, sin usuario', async () => {
    const { cookie, rid } = await registrar('d@ejemplo.test');
    const guardar = (cuerpo) => comoDueno(cookie, 'put', '/api/dueno/clave-cocina').send(cuerpo);
    expect((await guardar({})).status).toBe(400);
    expect((await guardar({ clave: '1234567' })).status).toBe(400); // etapa 8: mínimo 8
    expect((await guardar({ clave: '12345678' })).status).toBe(200);
    expect((await comoDueno(cookie, 'get', '/api/cuenta')).body.restaurante).not.toHaveProperty('cocina_usuario');

    const cocina = (clave) => api('get', `/api/r/${rid}/cocina/pedidos`).set('X-Clave', clave);
    expect((await cocina('12345678')).status).toBe(200);
    expect((await cocina('123456789')).status).toBe(401);
    expect((await api('get', `/api/r/${rid}/cocina/pedidos`)).status).toBe(401);
  });
});

describe('T20: editor de carta', () => {
  it('crea y edita un plato; la carta pública lo muestra sin coste y con imagen genérica', async () => {
    const { cookie, rid } = await registrar();
    const categoria = await primeraCategoria(cookie);
    const creado = await comoDueno(cookie, 'post', '/api/dueno/platos').send(ARROZ_NEGRO(categoria));
    expect(creado.status).toBe(201);
    expect(creado.body).toMatchObject({ nombre: 'Arroz negro', coste_centimos: 480, alergenos: ['moluscos'], trazas: ['crustaceos'] });

    const editado = await comoDueno(cookie, 'put', `/api/dueno/platos/${creado.body.id}`)
      .send({ ...ARROZ_NEGRO(categoria), precio_centimos: 1750, coste_centimos: null, ingredientes: [{ nombre: 'alioli', alergenos: ['huevos'] }] });
    expect(editado.body).toMatchObject({ precio_centimos: 1750, coste_centimos: null, alergenos: ['huevos'] });
    expect(editado.body.ingredientes).toEqual([{ nombre: 'alioli', alergenos: ['huevos'] }]);

    const carta = (await api('get', `/api/r/${rid}/carta`)).body;
    expect(carta.platos[0]).toMatchObject({ id: creado.body.id, imagen: '/platos/generico.svg' });
    expect(carta.platos[0]).not.toHaveProperty('coste_centimos');
    expect(carta.categorias.map((c) => c.id)).toEqual([categoria]);
  });

  it('rechaza códigos fuera de los 14, repetidos y categorías de otro restaurante', async () => {
    const { cookie } = await registrar();
    const categoria = await primeraCategoria(cookie);
    const malos = [
      { ingredientes: [{ nombre: 'kiwi', alergenos: ['kiwi'] }] },
      { trazas: ['gluten', 'gluten'] },
      { precio_centimos: -1 },
      { ficha_revisada: 'si' },
    ];
    for (const malo of malos) {
      expect((await comoDueno(cookie, 'post', '/api/dueno/platos').send({ ...ARROZ_NEGRO(categoria), ...malo })).status).toBe(400);
    }
    const ajena = await comoDueno(cookie, 'post', '/api/dueno/platos').send(ARROZ_NEGRO(1)); // la 1 es de la demo
    expect(ajena.body.codigo).toBe('categoria_no_existe');
  });

  it('un pedido con "es alérgica al marisco" sobre ese plato avisa por la tinta de calamar', async () => {
    const { rid, plato } = await restauranteCompleto('d@ejemplo.test');
    const pedido = (await pedir(rid, plato.id, 'es alérgica al marisco')).body;
    expect(pedido.lineas[0].avisos).toContainEqual(expect.objectContaining({ tipo: 'ingrediente', alergeno: 'moluscos' }));
  });

  it('un plato sin coste se puede pedir y sale en el panel sin margen', async () => {
    const { cookie, rid } = await registrar();
    const plato = (await comoDueno(cookie, 'post', '/api/dueno/platos')
      .send({ ...ARROZ_NEGRO(await primeraCategoria(cookie)), coste_centimos: null })).body;
    const codigo = (await pedir(rid, plato.id)).body.codigo;
    expect((await api('post', `/api/pedidos/${codigo}/confirmar`).send({ acepta_avisos: true })).body.estado).toBe('recibido');
    const panel = (await comoDueno(cookie, 'get', '/api/panel')).body;
    expect(panel.rentabilidad.platos[0]).toMatchObject({ unidades: 1, margen_total_centimos: null, margen_unidad_centimos: null });
    expect(panel.hoy).toMatchObject({ pedidos: 1, margen_centimos: 0 });
  });

  it('crea y renombra categorías; un nombre repetido da 409', async () => {
    const { cookie } = await registrar();
    const nueva = await comoDueno(cookie, 'post', '/api/dueno/categorias').send({ nombre: 'Arroces' });
    expect(nueva.status).toBe(201);
    expect(nueva.body).toMatchObject({ nombre: 'Arroces', orden: 5 });
    expect((await comoDueno(cookie, 'post', '/api/dueno/categorias').send({ nombre: 'arroces' })).body.codigo).toBe('categoria_repetida');
    expect((await comoDueno(cookie, 'put', `/api/dueno/categorias/${nueva.body.id}`).send({ nombre: 'Arroces y fideuás' })).body.nombre)
      .toBe('Arroces y fideuás');
    expect((await comoDueno(cookie, 'put', '/api/dueno/categorias/1').send({ nombre: 'Robo' })).body.codigo).toBe('categoria_no_existe');
  });

  it('PUT /api/dueno/restaurante cambia nombre y mesas', async () => {
    const { cookie } = await registrar();
    const res = await comoDueno(cookie, 'put', '/api/dueno/restaurante').send({ nombre: 'Casa Ana II', mesas: 20 });
    expect(res.body.restaurante).toMatchObject({ nombre: 'Casa Ana II', mesas: 20 });
  });
});

describe('T21: QR estable', () => {
  it('el QR (solo para el dueño) lleva /r/:rid/mesa/3?k=token y no cambia al editar nombre o mesas; fuera de rango, 404', async () => {
    const { cookie, rid } = await registrar();
    const qr = async () => (await comoDueno(cookie, 'get', '/api/dueno/mesas/3/qr').buffer(true)).body.toString();
    const antes = await qr();
    expect(antes).toBe(await qrDe(`http://localhost:5173/r/${rid}/mesa/3?k=${tokenDe(3, rid)}`));
    await comoDueno(cookie, 'put', '/api/dueno/restaurante').send({ nombre: 'Otro nombre', mesas: 9 });
    expect(await qr()).toBe(antes);
    expect((await comoDueno(cookie, 'get', '/api/dueno/mesas/10/qr')).body.codigo).toBe('mesa_no_existe');
    // Etapa 8: ya no hay QR de mesa público (llevaría el token).
    expect((await api('get', `/api/r/${rid}/mesas/3/qr`)).status).toBe(404);
    expect((await api('get', '/api/dueno/mesas/3/qr')).status).toBe(401);
  });

  it('el QR de cocina apunta a /r/:rid/cocina, sin contraseña dentro', async () => {
    const { rid } = await registrar();
    expect(await svg(`/api/r/${rid}/cocina/qr`)).toBe(await qrDe(`http://localhost:5173/r/${rid}/cocina`));
    expect((await api('get', '/api/r/noexiste/cocina/qr')).body.codigo).toBe('restaurante_no_existe');
  });
});

describe('T22: alias de la demo', () => {
  it('/api/carta y /api/r/lacomanda/carta dan lo mismo, y los enlaces de la demo apuntan a /r/lacomanda con token', async () => {
    const [alias, conRid] = await Promise.all([api('get', '/api/carta'), api('get', '/api/r/lacomanda/carta')]);
    expect(alias.body).toEqual(conRid.body);
    const login = await api('post', '/api/cuenta/entrar').send({ email: 'tecnara.grupo04@gmail.com', password: '1234' });
    const { body } = await comoDueno(cookieDe(login), 'get', '/api/dueno/mesas/enlaces');
    expect(body.mesas[3]).toEqual({ mesa: 4, ruta: `/r/lacomanda/mesa/4?k=${tokenDe(4)}` });
  });
});
