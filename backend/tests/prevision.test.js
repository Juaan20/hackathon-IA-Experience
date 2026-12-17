// Reto 4: previsión con rango e historia, y lo vendido hoy. Datos creados aquí, no los de la demo.
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/db.js';
import { leerPrevision, leerVendidoHoy } from '../src/panel.js';

const RID = 'prev0001';
const OTRO = 'prev0002';
const AHORA = new Date('2026-12-16T10:00:00Z'); // miércoles en Madrid
const MANANA = '2026-12-17'; // usa el 10/12, 3/12, 26/11 y 19/11

let codigo = 0;
let A;
let B;

function crearPlato(nombre, categoria) {
  return Number(db.prepare(
    `INSERT INTO platos (restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas, ficha_revisada)
     VALUES (?, ?, ?, '[]', '', 1000, NULL, '[]', 1)`,
  ).run(RID, categoria, nombre).lastInsertRowid);
}

function vender(fecha, plato, cantidad, estado = 'servido', rid = RID) {
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO pedidos (restaurante_id, codigo, mesa, estado, alergenos_marcados, requiere_aviso, modo, creado_en, enviado_en, fecha)
     VALUES (?, ?, 1, ?, '[]', 0, 'diccionario', ?, ?, ?)`,
  ).run(rid, `prev-${++codigo}`, estado, `${fecha}T12:00:00Z`, `${fecha}T12:00:00Z`, fecha);
  db.prepare(
    "INSERT INTO lineas (pedido_numero, plato_id, cantidad, precio_centimos, coste_centimos, nota, analisis) VALUES (?, ?, ?, 1000, NULL, '', '{}')",
  ).run(lastInsertRowid, plato, cantidad);
}

beforeEach(() => {
  const borrar = (sql) => [RID, OTRO].forEach((rid) => db.prepare(sql).run(rid));
  borrar('DELETE FROM lineas WHERE pedido_numero IN (SELECT numero FROM pedidos WHERE restaurante_id = ?)');
  for (const tabla of ['pedidos', 'platos', 'categorias']) borrar(`DELETE FROM ${tabla} WHERE restaurante_id = ?`);
  borrar('DELETE FROM restaurantes WHERE id = ?');
  for (const rid of [RID, OTRO]) {
    db.prepare("INSERT INTO restaurantes (id, nombre, mesas, clave_cocina_hash, creado_en) VALUES (?, 'Casa Prueba', 5, NULL, '2026-11-01T10:00:00Z')").run(rid);
  }
  const categoria = db.prepare("INSERT INTO categorias (restaurante_id, nombre, orden) VALUES (?, 'Principales', 1)").run(RID).lastInsertRowid;
  A = crearPlato('Lentejas', categoria);
  B = crearPlato('Croquetas', categoria);
});

const platoDe = (prevision, id) => prevision.platos.find((p) => p.plato_id === id);

describe('leerPrevision', () => {
  it('con historia: media, rango de los cuatro días y preparar redondeado hacia arriba', () => {
    vender('2026-12-10', A, 3);
    vender('2026-11-26', A, 5);
    vender('2026-11-19', A, 1);
    vender('2026-11-19', A, 1);

    const p = leerPrevision(MANANA, AHORA, RID);
    expect(p.fechas_usadas).toEqual(['2026-12-10', '2026-12-03', '2026-11-26', '2026-11-19']);
    expect(platoDe(p, A)).toEqual({
      plato_id: A, nombre: 'Lentejas', unidades: [3, 0, 5, 2], media: 2.5, preparar: 3,
      minimo: 0, maximo: 5, tiene_historia: true, agotado: false,
    });
  });

  it('venta 0 con historia: el plato no se vendió, pero hay datos', () => {
    vender('2026-12-03', A, 4);
    expect(platoDe(leerPrevision(MANANA, AHORA, RID), B)).toMatchObject({
      unidades: [0, 0, 0, 0], media: 0, preparar: 0, minimo: 0, maximo: 0, tiene_historia: true,
    });
  });

  it('sin historia: sin pedidos de venta esas fechas no hay datos (los anulados, de otros días o de otro restaurante no cuentan)', () => {
    vender('2026-12-03', A, 4, 'anulado');
    vender('2026-12-03', A, 4, 'borrador');
    vender('2026-12-11', A, 4); // no es jueves
    vender('2026-12-03', A, 4, 'servido', OTRO); // otro restaurante
    const p = leerPrevision(MANANA, AHORA, RID);
    expect(p.platos.map((x) => x.tiene_historia)).toEqual([false, false]);
    expect(platoDe(p, A)).toMatchObject({ unidades: [0, 0, 0, 0], preparar: 0 });
  });

  it('dice si el plato está agotado', () => {
    db.prepare('UPDATE platos SET agotado = 1 WHERE id = ?').run(A);
    expect(platoDe(leerPrevision(MANANA, AHORA, RID), A).agotado).toBe(true);
  });
});

describe('leerVendidoHoy', () => {
  it('cuenta lo vendido hoy en estados de venta frente a la previsión de hoy', () => {
    // Miércoles anteriores: 9/12, 2/12, 25/11 y 18/11. A: media 4, preparar 4. B: nunca se vende.
    for (const fecha of ['2026-12-09', '2026-12-02', '2026-11-25', '2026-11-18']) vender(fecha, A, 4);
    vender('2026-12-16', A, 2);
    vender('2026-12-16', A, 1, 'recibido');
    vender('2026-12-16', A, 5, 'borrador');
    vender('2026-12-16', A, 5, 'anulado');
    vender('2026-12-16', B, 2); // previsión 0 y se vende hoy
    vender('2026-12-16', A, 9, 'servido', OTRO); // otro restaurante

    // B tiene previsión 0: no entra aunque se venda hoy, no hay nada con lo que compararlo.
    expect(leerVendidoHoy(AHORA, RID)).toEqual([{ plato_id: A, nombre: 'Lentejas', agotado: false, prevision: 4, vendidas: 3 }]);
  });

  it('sin historia no hay nada que comparar', () => {
    vender('2026-12-16', A, 3);
    expect(leerVendidoHoy(AHORA, RID)).toEqual([]);
  });
});
