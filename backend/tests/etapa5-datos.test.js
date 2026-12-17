// Etapa 5, B1: restaurante demo, categorías, cuenta de la demo, carta nueva y reinicio aislado.
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { coincide, hashear } from '../src/cuenta.js';
import { db, leerPlatos } from '../src/db.js';
import { EMAIL_DEMO, sembrar, sembrarSiVacio } from '../src/seed.js';
import { app, sesionDe } from './ayuda.js';

// Un segundo restaurante con un plato y un pedido, para comprobar que el seed no lo toca.
function crearOtroRestaurante() {
  db.prepare("INSERT INTO restaurantes (id, nombre, mesas, clave_cocina_hash, creado_en) VALUES ('otro0001', 'Casa Ana', 5, NULL, '2026-12-16T10:00:00Z')").run();
  db.prepare("INSERT INTO duenos (email, password_hash, restaurante_id, creado_en) VALUES ('ana@ejemplo.test', ?, 'otro0001', '2026-12-16T10:00:00Z')")
    .run(hashear('contrasena-de-ana'));
  const { lastInsertRowid: categoria } = db
    .prepare("INSERT INTO categorias (restaurante_id, nombre, orden) VALUES ('otro0001', 'Arroces', 1)").run();
  const { lastInsertRowid: plato } = db
    .prepare(
      `INSERT INTO platos (restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas, ficha_revisada)
       VALUES ('otro0001', ?, 'Arroz negro', '["arroz negro"]', '', 1600, NULL, '[]', 1)`,
    ).run(categoria);
  db.prepare("INSERT INTO ingredientes (plato_id, nombre, alergenos) VALUES (?, 'tinta de calamar', '[\"moluscos\"]')").run(plato);
  db.prepare(
    "INSERT INTO pedidos (restaurante_id, codigo, mesa, estado, alergenos_marcados, requiere_aviso, modo, creado_en) VALUES ('otro0001', 'cod-otro', 1, 'recibido', '[]', 0, 'diccionario', '2026-12-16T10:00:00Z')",
  ).run();
  return Number(plato);
}

const contar = (sql, ...p) => db.prepare(sql).get(...p).n;

beforeEach(() => {
  for (const tabla of ['lineas', 'pedidos', 'cobros', 'llamadas', 'sesiones_mesa', 'puestos', 'ingredientes', 'platos', 'categorias', 'sesiones', 'duenos', 'restaurantes']) {
    db.exec(`DELETE FROM ${tabla}`);
  }
  sembrar(new Date('2026-12-16T13:00:00Z'));
});

describe('B1: seed del restaurante demo', () => {
  it('crea La Comanda con 15 mesas, 4 categorías, los 20 platos y el oculto del menú del día', () => {
    expect(db.prepare("SELECT nombre, mesas FROM restaurantes WHERE id = 'lacomanda'").get()).toEqual({ nombre: 'La Comanda', mesas: 15 });
    expect(db.prepare("SELECT id, nombre FROM categorias WHERE restaurante_id = 'lacomanda' ORDER BY orden").all()).toEqual([
      { id: 1, nombre: 'Entrantes' }, { id: 2, nombre: 'Principales' }, { id: 3, nombre: 'Postres' }, { id: 4, nombre: 'Bebidas' },
    ]);
    expect(contar("SELECT COUNT(*) AS n FROM platos WHERE restaurante_id = 'lacomanda' AND oculto = 0")).toBe(20);
    expect(contar("SELECT COUNT(*) AS n FROM platos WHERE restaurante_id = 'lacomanda' AND oculto = 1")).toBe(1);
    expect(contar("SELECT COUNT(*) AS n FROM pedidos WHERE restaurante_id <> 'lacomanda'")).toBe(0);
  });

  it('crea la cuenta de la demo con contraseña y clave de cocina guardadas con hash', () => {
    const dueno = db.prepare('SELECT password_hash, restaurante_id FROM duenos WHERE email = ?').get(EMAIL_DEMO);
    expect(dueno.restaurante_id).toBe('lacomanda');
    expect(dueno.password_hash).not.toContain('1234');
    expect(coincide('1234', dueno.password_hash)).toBe(true);
    // Etapa 9: la contraseña de cocina es el código del puesto «Cocina».
    const { clave_hash } = db.prepare("SELECT clave_hash FROM puestos WHERE restaurante_id = 'lacomanda' AND tipo = 'cocina'").get();
    expect(coincide('cocina1234', clave_hash)).toBe(true);
  });

  it('la clave de cocina que pone el dueño sobrevive a reiniciar y a arrancar de nuevo', () => {
    const cocina = "SELECT clave_hash FROM puestos WHERE restaurante_id = 'lacomanda' AND tipo = 'cocina'";
    db.prepare("UPDATE puestos SET clave_hash = ? WHERE restaurante_id = 'lacomanda' AND tipo = 'cocina'").run(hashear('clave-del-dueno'));
    sembrar(new Date('2026-12-16T13:00:00Z'));
    sembrarSiVacio();
    expect(coincide('clave-del-dueno', db.prepare(cocina).get().clave_hash)).toBe(true);
  });

  it('reiniciar dos veces no duplica la cuenta ni las categorías', () => {
    sembrar(new Date('2026-12-16T13:00:00Z'));
    expect(contar('SELECT COUNT(*) AS n FROM duenos')).toBe(1);
    expect(contar("SELECT COUNT(*) AS n FROM categorias WHERE restaurante_id = 'lacomanda'")).toBe(4);
  });

  it('reiniciar no toca los platos, pedidos ni cuentas de otro restaurante (T24)', () => {
    const plato = crearOtroRestaurante();
    sembrar(new Date('2026-12-16T13:00:00Z'));
    expect(contar("SELECT COUNT(*) AS n FROM platos WHERE restaurante_id = 'otro0001'")).toBe(1);
    expect(contar('SELECT COUNT(*) AS n FROM ingredientes WHERE plato_id = ?', plato)).toBe(1);
    expect(contar("SELECT COUNT(*) AS n FROM pedidos WHERE codigo = 'cod-otro'")).toBe(1);
    expect(contar("SELECT COUNT(*) AS n FROM duenos WHERE email = 'ana@ejemplo.test'")).toBe(1);
  });

  it('leerPlatos solo devuelve los del restaurante pedido', () => {
    crearOtroRestaurante();
    expect(leerPlatos()).toHaveLength(20);
    expect(leerPlatos('otro0001').map((p) => p.nombre)).toEqual(['Arroz negro']);
  });
});

describe('B1: carta con categorías e imagen (plan 7.3)', () => {
  it('trae restaurante_id, categorías en orden y categoria_id e imagen en cada plato, sin coste', async () => {
    const { body } = await request(app).get('/api/carta');
    expect(body.restaurante_id).toBe('lacomanda');
    expect(body.restaurante).toBe('La Comanda');
    expect(body.categorias.map((c) => c.nombre)).toEqual(['Entrantes', 'Principales', 'Postres', 'Bebidas']);
    const arroz = body.platos.find((p) => p.id === 7);
    expect(arroz).toMatchObject({ categoria_id: 2, imagen: '/platos/7.svg' });
    expect(arroz).not.toHaveProperty('categoria');
    expect(body.platos.some((p) => 'coste_centimos' in p)).toBe(false);
  });

  it('no mezcla platos de otro restaurante', async () => {
    crearOtroRestaurante();
    const { body } = await request(app).get('/api/carta');
    expect(body.platos).toHaveLength(20);
    expect(body.platos.some((p) => p.nombre === 'Arroz negro')).toBe(false);
  });

  it('un pedido de demo con un plato de otro restaurante da 404 plato_no_existe', async () => {
    const plato = crearOtroRestaurante();
    const res = await request(app).post('/api/pedidos').set('X-Sesion', sesionDe(4)).send({ mesa: 4, alergenos_marcados: [], lineas: [{ plato_id: plato, cantidad: 1, nota: '' }] });
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('plato_no_existe');
  });
});

describe('B1: hash con scrypt', () => {
  it('dos hashes del mismo texto son distintos y los dos coinciden', () => {
    const a = hashear('una-contrasena');
    const b = hashear('una-contrasena');
    expect(a).not.toBe(b);
    expect(coincide('una-contrasena', a) && coincide('una-contrasena', b)).toBe(true);
    expect(coincide('otra', a)).toBe(false);
  });

  it.each([null, '', 'sin-separador', 'ab:cd'])('un hash nulo o mal formado (%s) nunca coincide', (guardado) => {
    expect(coincide('loquesea', guardado)).toBe(false);
  });
});
