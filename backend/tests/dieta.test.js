// Dieta declarada por el dueño en cada plato: vegano y vegetariano (sello en la ficha, no son alérgenos).
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

const { app, sembrar, entrarDemo, otraIp } = await import('./ayuda.js');
const { db } = await import('../src/db.js');

const api = (metodo, ruta) => request(app)[metodo](ruta).set('X-Forwarded-For', otraIp());

beforeEach(() => {
  for (const tabla of ['lineas', 'pedidos', 'cobros', 'llamadas', 'sesiones_mesa', 'puestos', 'ingredientes', 'platos', 'categorias', 'sesiones', 'duenos', 'restaurantes']) {
    db.exec(`DELETE FROM ${tabla}`);
  }
  sembrar();
});

const platoBase = (categoria_id, extra = {}) => ({
  nombre: 'Tortilla', categoria_id, precio_centimos: 800, coste_centimos: 200, descripcion: '',
  ingredientes: [], trazas: [], ficha_revisada: true, ...extra,
});

describe('dieta vegano / vegetariano', () => {
  it('el dueño los guarda y la carta pública los devuelve como booleanos; vegano implica vegetariano', async () => {
    const cookie = await entrarDemo();
    const cartaDueno = await api('get', '/api/dueno/carta').set('Cookie', cookie);
    const categoria = cartaDueno.body.categorias[0].id;

    const vegano = await api('post', '/api/dueno/platos').set('Cookie', cookie).send(platoBase(categoria, { vegano: true }));
    expect(vegano.status).toBe(201);
    expect(vegano.body).toMatchObject({ vegano: true, vegetariano: true });

    const vegetariano = await api('post', '/api/dueno/platos').set('Cookie', cookie)
      .send(platoBase(categoria, { nombre: 'Tarta', vegetariano: true }));
    expect(vegetariano.body).toMatchObject({ vegano: false, vegetariano: true });

    const publica = await api('get', '/api/carta');
    expect(publica.body.platos.find((p) => p.id === vegano.body.id)).toMatchObject({ vegano: true, vegetariano: true });
    expect(publica.body.platos.find((p) => p.id === vegetariano.body.id)).toMatchObject({ vegano: false, vegetariano: true });
  });

  it('al editar se pueden quitar y no se guardan valores que no sean booleanos', async () => {
    const cookie = await entrarDemo();
    const categoria = (await api('get', '/api/dueno/carta').set('Cookie', cookie)).body.categorias[0].id;
    const creado = await api('post', '/api/dueno/platos').set('Cookie', cookie).send(platoBase(categoria, { vegano: true }));

    const editado = await api('put', `/api/dueno/platos/${creado.body.id}`).set('Cookie', cookie)
      .send(platoBase(categoria, { vegano: false, vegetariano: false }));
    expect(editado.status).toBe(200);
    expect(editado.body).toMatchObject({ vegano: false, vegetariano: false });

    const malo = await api('post', '/api/dueno/platos').set('Cookie', cookie).send(platoBase(categoria, { vegano: 'si' }));
    expect(malo.status).toBe(400);
    expect(malo.body.codigo).toBe('datos_no_validos');
  });
});
