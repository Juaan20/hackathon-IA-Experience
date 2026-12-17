import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, CLAVE, entrarDemo } = await import('./ayuda.js');
const { limpiarCacheChat } = await import('../src/chat.js');
const request = (await import('supertest')).default;

// Etapa 5 (decisión 16): el panel se abre con la sesión del dueño, no con la clave de cocina.
let cookie;
const conSesion = (peticion) => peticion.set('Cookie', cookie);
const fechaMadrid = (fecha) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(fecha);
const manana = () => {
  const d = new Date(`${fechaMadrid(new Date())}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => {
  sembrar();
  cookie = await entrarDemo();
});
beforeEach(() => {
  sembrar();
  limpiarCacheChat();
});

describe('rutas del panel', () => {
  it('sin sesión da 401 en panel, chat y previsión, aunque lleve la clave de cocina (T23)', async () => {
    for (const [metodo, ruta] of [['get', '/api/panel'], ['post', '/api/panel/chat'], ['get', '/api/panel/prevision']]) {
      const r = await request(app)[metodo](ruta).set('X-Clave', CLAVE).send(metodo === 'post' ? { pregunta: 'hola' } : undefined);
      expect(r.status).toBe(401);
      expect(r.body.codigo).toBe('sesion_no_valida');
    }
  });

  it('GET /api/panel devuelve hoy y rentabilidad', async () => {
    const { status, body } = await conSesion(request(app).get('/api/panel'));
    expect(status).toBe(200);
    expect(body.hoy).toMatchObject({ pedidos: 11 });
    expect(body.hoy.ultimas).toHaveLength(5);
    expect(body.rentabilidad).toMatchObject({ dia_semana: null, orden: 'margen_total' });
    expect(body.rentabilidad.platos.length).toBeGreaterThan(0);
  });

  it('GET /api/panel valida filtros', async () => {
    const martes = await conSesion(request(app).get('/api/panel?dia_semana=2&orden=unidades'));
    expect(martes.status).toBe(200);
    expect(martes.body.rentabilidad).toMatchObject({ dia_semana: 2, orden: 'unidades' });
    expect((await conSesion(request(app).get('/api/panel?dia_semana=9'))).status).toBe(400);
    expect((await conSesion(request(app).get('/api/panel?orden=raro'))).status).toBe(400);
  });

  it('POST /api/panel/chat sin IA responde con plantilla y modo diccionario', async () => {
    const { status, body } = await conSesion(request(app).post('/api/panel/chat'))
      .send({ pregunta: '¿Qué producto me sale más rentable el martes?', sin_ia: true });
    expect(status).toBe(200);
    expect(body.consulta).toEqual({ tipo: 'rentabilidad', dia_semana: 2, orden: 'margen_total' });
    expect(body.contexto).toEqual(expect.any(Array));
    expect(body.detalle).toHaveLength(3);
    expect(body.modo).toBe('diccionario');
    expect(body.platos).toHaveLength(3);
    expect(body.respuesta).toMatch(/^Los martes de los últimos 28 días, el plato con más margen total es/);
  });

  it('POST /api/panel/chat valida la pregunta', async () => {
    expect((await conSesion(request(app).post('/api/panel/chat')).send({ pregunta: '' })).status).toBe(400);
    expect((await conSesion(request(app).post('/api/panel/chat')).send({ pregunta: 'x'.repeat(301) })).status).toBe(400);
    expect((await conSesion(request(app).post('/api/panel/chat')).send({ pregunta: 'hola', sin_ia: 'no' })).status).toBe(400);
  });

  it('GET /api/panel/prevision devuelve mañana y valida la fecha', async () => {
    const fecha = manana();
    const { status, body } = await conSesion(request(app).get(`/api/panel/prevision?fecha=${fecha}`));
    expect(status).toBe(200);
    expect(body.fecha).toBe(fecha);
    expect(body.fechas_usadas).toHaveLength(4);
    expect(body.platos.length).toBeGreaterThan(0);

    expect((await conSesion(request(app).get('/api/panel/prevision?fecha=2020-01-01'))).status).toBe(400);
  });
});
