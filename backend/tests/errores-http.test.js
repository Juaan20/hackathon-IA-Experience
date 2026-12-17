// Cómo responde la API cuando algo va mal: siempre JSON con `codigo`, sin trazas ni detalles internos.
import request from 'supertest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { db } from '../src/db.js';
import { app, otraIp, sembrar } from './ayuda.js';

beforeAll(() => sembrar());
afterEach(() => vi.restoreAllMocks());

describe('peticiones mal formadas', () => {
  it('un JSON roto da 400 datos_no_validos, no un 500 ni una página HTML', async () => {
    const res = await request(app).post('/api/cuenta/entrar').set('X-Forwarded-For', otraIp())
      .set('Content-Type', 'application/json').send('{"email": "a@b.es", ');
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('datos_no_validos');
    expect(res.type).toBe('application/json');
  });

  it.each([
    ['sin cuerpo', undefined],
    ['con un array', '[1,2,3]'],
    ['con un texto suelto', '"hola"'],
  ])('un login %s da 400 y no se cae', async (_, cuerpo) => {
    const peticion = request(app).post('/api/cuenta/entrar').set('X-Forwarded-For', otraIp());
    const res = cuerpo === undefined ? await peticion : await peticion.set('Content-Type', 'application/json').send(cuerpo);
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('datos_no_validos');
  });

  it('una ruta de la API que no existe da 404 en JSON', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('ruta_no_encontrada');
  });

  it('un restaurante que no existe da 404 en JSON, no datos de otro', async () => {
    const res = await request(app).get('/api/r/zzzzzzzz/carta');
    expect(res.status).toBe(404);
    expect(res.type).toBe('application/json');
  });
});

describe('fallos internos', () => {
  it('un error inesperado da 500 genérico: sin traza, sin SQL y sin rutas de ficheros', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db, 'prepare').mockImplementation(() => {
      throw new Error('SQLITE_ERROR: no such table secreta_interna en C:\\datos\\data.db');
    });
    const res = await request(app).get('/api/carta');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Algo ha fallado. Inténtalo de nuevo.', codigo: 'error_interno' });
    expect(JSON.stringify(res.body)).not.toMatch(/SQLITE|secreta_interna|data\.db|at \w+/);
  });

  it('tras un fallo interno la API sigue respondiendo con normalidad', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const roto = vi.spyOn(db, 'prepare').mockImplementationOnce(() => { throw new Error('boom'); });
    expect((await request(app).get('/api/carta')).status).toBe(500);
    roto.mockRestore();
    expect((await request(app).get('/api/carta')).status).toBe(200);
  });
});
