// Logo del restaurante: se sube desde Ajustes y sale en la carta (cabecera) y en la Cuenta.
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

const { app, sembrar, entrarDemo, otraIp } = await import('./ayuda.js');
const { db } = await import('../src/db.js');

const api = (metodo, ruta) => request(app)[metodo](ruta).set('X-Forwarded-For', otraIp());
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

beforeEach(() => {
  for (const tabla of ['lineas', 'pedidos', 'cobros', 'llamadas', 'sesiones_mesa', 'puestos', 'ingredientes', 'platos', 'categorias', 'sesiones', 'duenos', 'logos_restaurantes', 'restaurantes']) {
    db.exec(`DELETE FROM ${tabla}`);
  }
  sembrar();
});

describe('logo del restaurante', () => {
  it('sin sesión no se puede subir ni quitar', async () => {
    expect((await api('put', '/api/dueno/restaurante/logo').send({ imagen: PNG })).status).toBe(401);
    expect((await api('delete', '/api/dueno/restaurante/logo')).status).toBe(401);
  });

  it('el dueño lo sube, sale en la Cuenta y en la carta, y se puede quitar', async () => {
    const cookie = await entrarDemo();
    const subido = await api('put', '/api/dueno/restaurante/logo').set('Cookie', cookie).send({ imagen: PNG });
    expect(subido.status).toBe(200);
    const logo = subido.body.restaurante.logo;
    expect(logo).toMatch(/^\/api\/r\/lacomanda\/logo\?v=\d+$/);

    const imagen = await request(app).get('/api/r/lacomanda/logo');
    expect(imagen.status).toBe(200);
    expect(imagen.headers['content-type']).toMatch(/^image\/png/);
    expect(imagen.body.length).toBeGreaterThan(0);

    expect((await api('get', '/api/carta')).body.marca.logo).toBe(logo);
    expect((await api('get', '/api/cuenta').set('Cookie', cookie)).body.restaurante.logo).toBe(logo);

    const borrado = await api('delete', '/api/dueno/restaurante/logo').set('Cookie', cookie);
    expect(borrado.status).toBe(200);
    expect(borrado.body.restaurante.logo).toBeNull();
    expect((await request(app).get('/api/r/lacomanda/logo')).status).toBe(404);
    expect((await api('get', '/api/carta')).body.marca.logo).toBeNull();
  });

  it('rechaza una imagen que no es JPEG, PNG o WebP', async () => {
    const cookie = await entrarDemo();
    const res = await api('put', '/api/dueno/restaurante/logo').set('Cookie', cookie).send({ imagen: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' });
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('foto_no_valida');
  });
});
