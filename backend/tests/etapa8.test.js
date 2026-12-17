// Etapa 8 (plan 15): seguridad. Token de mesa, límites, CSRF, cabeceras, fotos, avisos por estación y producción.
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, CLAVE, CLAVE_TPV, crear, linea, confirmar, entrarDemo, otraIp, cookieDe, tokenDe, sesionDe } = await import('./ayuda.js');
const { db } = await import('../src/db.js');
const { contrasenaDemo, COCINA_PRUEBA } = await import('../src/cuenta.js');

let cookie;
const dueno = (metodo, ruta) => request(app)[metodo](ruta).set('Cookie', cookie);
const pedir = (mesa, token, base = '/api') =>
  request(app).post(`${base}/pedidos`).set('X-Forwarded-For', otraIp()).set('X-Sesion', token ?? '')
    .send({ mesa, alergenos_marcados: [], lineas: [linea(19)] });
const conEntorno = async (variables, fn) => {
  const antes = Object.fromEntries(Object.keys(variables).map((k) => [k, process.env[k]]));
  Object.assign(process.env, variables);
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(antes)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
};

beforeEach(async () => {
  sembrar();
  cookie = await entrarDemo();
});
afterEach(() => vi.restoreAllMocks());

// Etapa 10: el token del QR (X-Mesa) solo sirve para unirse; con la sesión (X-Sesion) se pide, se mira y se llama.
const unirse = (mesa, token, base = '/api') => request(app).post(`${base}/mesas/${mesa}/unirse`).set('X-Mesa', token ?? '');

describe('token de mesa', () => {
  it('sin sesión, con la de otra mesa, con una inventada o con el token del QR no se puede pedir; con la suya, sí', async () => {
    expect((await pedir(4)).body.codigo).toBe('sesion_no_valida');
    expect((await pedir(4, sesionDe(5))).status).toBe(403);
    expect((await pedir(4, 'x'.repeat(43))).status).toBe(403);
    expect((await pedir(4, tokenDe(4))).status).toBe(403);
    expect((await pedir(4, sesionDe(4))).status).toBe(201);
    expect((await pedir(4, sesionDe(4), '/api/r/lacomanda')).status).toBe(201);
  });

  it('sin el token del QR de esa mesa no hay forma de unirse', async () => {
    expect((await unirse(4)).body.codigo).toBe('mesa_sin_permiso');
    expect((await unirse(4, tokenDe(5))).status).toBe(403);
    expect((await unirse(4, 'x'.repeat(22))).status).toBe(403);
    expect((await unirse(4, tokenDe(4))).status).toBe(201);
  });

  it('el token de un restaurante no vale en otro', async () => {
    const registro = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
      .send({ email: 'b@ejemplo.test', password: 'contrasena-segura', restaurante: 'B', mesas: 6 });
    const rid = registro.body.restaurante.id;
    expect((await pedir(4, sesionDe(4), `/api/r/${rid}`)).status).toBe(403);
    expect((await unirse(4, tokenDe(4), `/api/r/${rid}`)).status).toBe(403);
    expect(tokenDe(4, rid)).not.toBe(tokenDe(4));
  });

  it('«La mesa» y las llamadas también exigen la sesión de esa mesa', async () => {
    expect((await request(app).get('/api/mesas/4/pedido')).status).toBe(403);
    expect((await request(app).get('/api/mesas/4/pedido').set('X-Sesion', sesionDe(3))).status).toBe(403);
    expect((await request(app).get('/api/mesas/4/pedido').set('X-Mesa', tokenDe(4))).status).toBe(403);
    expect((await request(app).get('/api/mesas/4/pedido').set('X-Sesion', sesionDe(4))).status).toBe(200);
    expect((await request(app).post('/api/mesas/4/llamadas').send({ tipo: 'camarero' })).status).toBe(403);
    expect((await request(app).post('/api/mesas/4/llamadas').set('X-Mesa', tokenDe(4)).send({ tipo: 'camarero' })).status).toBe(403);
    expect((await request(app).post('/api/mesas/4/llamadas').set('X-Sesion', sesionDe(4)).send({ tipo: 'camarero' })).status).toBe(201);
  });

  it('regenerar los QR invalida los tokens anteriores; los enlaces nuevos llevan el nuevo', async () => {
    const viejo = tokenDe(4);
    expect((await dueno('post', '/api/dueno/mesas/regenerar-qr')).body).toEqual({ ok: true });
    expect((await unirse(4, viejo)).status).toBe(403);
    const nuevo = tokenDe(4);
    expect(nuevo).not.toBe(viejo);
    expect((await dueno('get', '/api/dueno/mesas/enlaces')).body.mesas[3].ruta).toBe(`/r/lacomanda/mesa/4?k=${nuevo}`);
    const { status, body } = await unirse(4, nuevo);
    expect(status).toBe(201);
    expect((await pedir(4, body.sesion)).status).toBe(201);
  });

  it('los enlaces y QR de mesa son solo para el dueño', async () => {
    expect((await request(app).get('/api/dueno/mesas/enlaces')).status).toBe(401);
    expect((await request(app).get('/api/dueno/mesas/4/qr')).status).toBe(401);
    expect((await request(app).post('/api/dueno/mesas/regenerar-qr')).status).toBe(401);
  });
});

describe('límites por IP', () => {
  it('llamadas: pasado el límite, 429', async () => {
    await conEntorno({ LIMITE_LLAMADAS_POR_MINUTO: '2' }, async () => {
      const ip = otraIp();
      const sesion = sesionDe(4);
      const llamar = () => request(app).post('/api/mesas/4/llamadas').set('X-Forwarded-For', ip).set('X-Sesion', sesion).send({ tipo: 'camarero' });
      expect((await llamar()).status).toBe(201);
      expect((await llamar()).status).toBe(200);
      expect((await llamar()).body.codigo).toBe('demasiados_intentos');
    });
  });

  it('pedidos: pasado el límite, 429', async () => {
    await conEntorno({ LIMITE_PEDIDOS_POR_MINUTO: '1' }, async () => {
      const ip = otraIp();
      const sesion = sesionDe(4);
      const uno = () => request(app).post('/api/pedidos').set('X-Forwarded-For', ip).set('X-Sesion', sesion)
        .send({ mesa: 4, alergenos_marcados: [], lineas: [linea(19)] });
      expect((await uno()).status).toBe(201);
      expect((await uno()).status).toBe(429);
    });
  });

  it('contraseña de cocina: tras los fallos, bloqueada un minuto aunque luego se acierte', async () => {
    await conEntorno({ LIMITE_FALLOS_CLAVE_POR_MINUTO: '3' }, async () => {
      const ip = otraIp();
      const probar = (clave) => request(app).get('/api/cocina/pedidos').set('X-Forwarded-For', ip).set('X-Clave', clave);
      for (let i = 0; i < 3; i++) expect((await probar('mala-clave')).status).toBe(401);
      expect((await probar(CLAVE)).body.codigo).toBe('demasiados_intentos');
      expect((await request(app).get('/api/cocina/pedidos').set('X-Forwarded-For', otraIp()).set('X-Clave', CLAVE)).status).toBe(200);
    });
  });

  it('login: 5 intentos por minuto y email aunque se cambie de IP', async () => {
    await conEntorno({ LIMITE_LOGIN_EMAIL_POR_MINUTO: '5' }, async () => {
      const entrar = () => request(app).post('/api/cuenta/entrar').set('X-Forwarded-For', otraIp())
        .send({ email: 'victima@ejemplo.test', password: 'probando-1234' });
      for (let i = 0; i < 5; i++) expect((await entrar()).body.codigo).toBe('credenciales_incorrectas');
      expect((await entrar()).body.codigo).toBe('demasiados_intentos');
    });
  });
});

describe('CSRF, cabeceras y tamaños', () => {
  it('lo que cambia datos desde otra web da 403; desde la nuestra, pasa', async () => {
    const res = await dueno('post', '/api/dueno/mesas/regenerar-qr').set('Origin', 'https://malvado.example');
    expect(res.body.codigo).toBe('origen_no_permitido');
    const host = 'localhost:9999';
    expect((await dueno('post', '/api/dueno/mesas/regenerar-qr').set('Host', host).set('Origin', `http://${host}`)).status).toBe(200);
    expect((await request(app).get('/api/carta').set('Origin', 'https://malvado.example')).status).toBe(200); // leer sí
  });

  it('todas las respuestas llevan cabeceras de seguridad; la API, sin CSP', async () => {
    const res = await request(app).get('/api/carta');
    expect(res.headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'no-referrer',
    });
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toBeUndefined();
  });

  it('el cuerpo grande de las fotos solo se lee con sesión: sin ella, 401 (no 413)', async () => {
    const enorme = JSON.stringify({ imagen: `data:image/png;base64,${'A'.repeat(1_400_000)}` });
    // El servidor contesta 401 sin leer el cuerpo (eso es lo que se prueba); a veces el cliente ve antes la conexión
    // cerrada mientras aún envía (EPIPE/ECONNRESET). Las dos cosas significan que no se ha leído: nunca 413 ni 200.
    try {
      const res = await request(app).put('/api/dueno/platos/1/foto').type('json').send(enorme);
      expect(res.status).toBe(401);
    } catch (error) {
      expect(['EPIPE', 'ECONNRESET']).toContain(error.code);
    }
  });

  it('una «foto» que no es imagen de verdad se rechaza aunque diga image/png', async () => {
    const html = Buffer.from('<html><script>alert(1)</script></html>').toString('base64');
    expect((await dueno('put', '/api/dueno/platos/1/foto').send({ imagen: `data:image/png;base64,${html}` })).body.codigo).toBe('foto_no_valida');
  });

  it('la contraseña de cocina necesita al menos 8 caracteres', async () => {
    expect((await dueno('put', '/api/dueno/clave-cocina').send({ clave: '1234567' })).status).toBe(400);
  });
});

describe('seguridad alimentaria', () => {
  it('el «aviso visto» de barra (desde el TPV) no desbloquea a cocina, ni al revés', async () => {
    const { body } = await crear([linea(7, 'es alérgica al marisco'), linea(19)]);
    await confirmar(body.codigo);
    const conClave = (metodo, ruta) => request(app)[metodo](ruta).set('X-Clave', CLAVE);
    expect((await request(app).post(`/api/barra/pedidos/${body.codigo}/aviso-visto`).set('X-Clave', CLAVE_TPV)).status).toBe(200);
    expect((await conClave('patch', `/api/cocina/pedidos/${body.codigo}`).send({ estado: 'preparando' })).body.codigo).toBe('aviso_sin_ver');
    expect((await conClave('post', `/api/cocina/pedidos/${body.codigo}/aviso-visto`)).status).toBe(200);
    expect((await conClave('patch', `/api/cocina/pedidos/${body.codigo}`).send({ estado: 'preparando' })).status).toBe(200);
    // Al revés: el visto de cocina no desbloquea la barra del TPV.
    const otro = (await crear([linea(7, 'es alérgica al marisco'), linea(19)])).body;
    await confirmar(otro.codigo);
    const conTpv = (metodo, ruta) => request(app)[metodo](ruta).set('X-Clave', CLAVE_TPV);
    expect((await conClave('post', `/api/cocina/pedidos/${otro.codigo}/aviso-visto`)).status).toBe(200);
    expect((await conTpv('patch', `/api/barra/pedidos/${otro.codigo}`).send({ estado: 'listo' })).body.codigo).toBe('aviso_sin_ver');
    expect((await conTpv('post', `/api/barra/pedidos/${otro.codigo}/aviso-visto`)).status).toBe(200);
    expect((await conTpv('patch', `/api/barra/pedidos/${otro.codigo}`).send({ estado: 'listo' })).status).toBe(200);
  });

  it('un borrador de hace más de 30 minutos no se puede enviar: hay que revisarlo otra vez', async () => {
    const { body } = await crear([linea(19)]);
    db.prepare('UPDATE pedidos SET creado_en = ? WHERE codigo = ?').run(new Date(Date.now() - 31 * 60_000).toISOString(), body.codigo);
    expect((await confirmar(body.codigo)).body.codigo).toBe('borrador_caducado');
  });
});

describe('producción', () => {
  it('sin variables, la cuenta de prueba y su cocina tienen contraseñas que nadie conoce', async () => {
    await conEntorno({ NODE_ENV: 'production', CONTRASENA_DEMO: '', CLAVE_COCINA_DEMO: '' }, async () => {
      expect(contrasenaDemo()).not.toBe('1234');
      expect(contrasenaDemo().length).toBeGreaterThanOrEqual(24);
      expect(COCINA_PRUEBA.clave).not.toBe('cocina1234');
    });
    expect(contrasenaDemo()).toBe('1234'); // en desarrollo y en la demo, la de siempre
  });

  it('el reinicio de la demo no existe en producción salvo que se permita', async () => {
    await conEntorno({ NODE_ENV: 'production', PERMITIR_REINICIO_DEMO: '' }, async () => {
      const res = await request(app).post('/api/demo/reiniciar').set('X-Clave', CLAVE).send({ confirmar: true });
      expect(res.status).toBe(404);
    });
  });
});
