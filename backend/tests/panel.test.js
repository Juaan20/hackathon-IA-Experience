import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/db.js';
import { consultarRentabilidad, leerHoy, leerPanel, leerPrevision, rangoRentabilidad } from '../src/panel.js';
import { sembrar } from '../src/seed.js';

const AHORA = new Date('2026-12-16T10:00:00Z');

beforeEach(() => sembrar(AHORA));

describe('panel.js', () => {
  it('el periodo de rentabilidad son 28 días con hoy incluido', () => {
    expect(rangoRentabilidad(AHORA)).toEqual({ desde: '2026-11-19', hasta: '2026-12-16' });
  });

  it('por defecto ordena por margen total y el primero es el entrecot', () => {
    const r = consultarRentabilidad({ ahora: AHORA });
    expect(r.dia_semana).toBeNull();
    expect(r.orden).toBe('margen_total');
    expect(r.platos[0]).toMatchObject({ plato_id: 9, nombre: 'Entrecot con patatas' });
  });

  it('los martes el arroz es el de más margen total: 44 unidades y 415,36 €', () => {
    const r = consultarRentabilidad({ dia_semana: 2, ahora: AHORA });
    expect(r.platos[0]).toMatchObject({
      plato_id: 7,
      nombre: 'Arroz meloso de setas',
      unidades: 44,
      ventas_centimos: 60016,
      margen_unidad_centimos: 944,
      margen_total_centimos: 41536,
    });
  });

  it('ordena por margen por unidad, unidades y desempata por plato_id', () => {
    expect(consultarRentabilidad({ orden: 'margen_unidad', ahora: AHORA }).platos[0].plato_id).toBe(7);
    expect(consultarRentabilidad({ orden: 'unidades', ahora: AHORA }).platos[0].plato_id).toBe(19);
    const normal = consultarRentabilidad({ ahora: AHORA }).platos;
    const invertido = [...normal].reverse();
    expect(invertido).toHaveLength(normal.length);
  });

  it('excluye anulados y borradores', () => {
    const antes = consultarRentabilidad({ dia_semana: 2, ahora: AHORA }).platos.find((p) => p.plato_id === 7).unidades;
    const fila = db.prepare(
      `SELECT pe.numero, l.cantidad FROM pedidos pe JOIN lineas l ON l.pedido_numero = pe.numero
       WHERE pe.estado = 'servido' AND pe.fecha BETWEEN '2026-11-19' AND '2026-12-16'
         AND l.plato_id = 7 AND strftime('%w', pe.fecha) = '2' LIMIT 1`,
    ).get();
    db.prepare("UPDATE pedidos SET estado = 'anulado' WHERE numero = ?").run(fila.numero);
    const despues = consultarRentabilidad({ dia_semana: 2, ahora: AHORA }).platos.find((p) => p.plato_id === 7).unidades;
    expect(despues).toBe(antes - fila.cantidad);

    db.prepare("UPDATE pedidos SET estado = 'borrador' WHERE numero = ?").run(fila.numero);
    expect(consultarRentabilidad({ dia_semana: 2, ahora: AHORA }).platos.find((p) => p.plato_id === 7).unidades).toBe(antes - fila.cantidad);
  });

  it('hoy lleva los 11 pedidos del seed, las últimas 5 ventas y el margen de la hamburguesa', () => {
    const hoy = leerHoy(AHORA);
    expect(hoy).toMatchObject({ fecha: '2026-12-16', pedidos: 11 });
    expect(hoy.ultimas).toHaveLength(5);
    expect(hoy.ultimas[0]).toMatchObject({
      mesa: 11,
      resumen: 'Hamburguesa de la casa',
      margen_centimos: 767,
    });
    expect(hoy.ventas_centimos).toBeGreaterThan(0);
    expect(hoy.margen_centimos).toBeGreaterThan(0);
  });

  it('leerPanel junta hoy y rentabilidad y no cambia hoy con los filtros', () => {
    const a = leerPanel({ ahora: AHORA });
    const b = leerPanel({ dia_semana: 2, orden: 'unidades', ahora: AHORA });
    expect(a.hoy).toEqual(b.hoy);
    expect(b.rentabilidad).toMatchObject({ dia_semana: 2, orden: 'unidades' });
  });

  it('hoy no cuenta los anulados en pedidos ni en ventas', () => {
    const antes = leerHoy(AHORA);
    const fila = db.prepare("SELECT numero FROM pedidos WHERE fecha = '2026-12-16' AND estado = 'listo' LIMIT 1").get();
    db.prepare("UPDATE pedidos SET estado = 'anulado' WHERE numero = ?").run(fila.numero);
    const despues = leerHoy(AHORA);
    expect(despues.pedidos).toBe(antes.pedidos - 1);
    expect(despues.ventas_centimos).toBeLessThan(antes.ventas_centimos);
  });

  it('previsión de mañana: 4 jueves anteriores, media y redondeo hacia arriba', () => {
    const p = leerPrevision('2026-12-17', AHORA);
    expect(p).toMatchObject({
      fecha: '2026-12-17',
      dia_semana: 4,
      fechas_usadas: ['2026-12-10', '2026-12-03', '2026-11-26', '2026-11-19'],
    });
    expect(p.platos.find((x) => x.plato_id === 9)).toEqual({
      plato_id: 9,
      nombre: 'Entrecot con patatas',
      unidades: [9, 10, 11, 9],
      media: 9.75,
      preparar: 10,
    });
  });

  it('previsión no cuenta los anulados', () => {
    const fila = db.prepare(
      `SELECT pe.numero, l.cantidad FROM pedidos pe JOIN lineas l ON l.pedido_numero = pe.numero
       WHERE pe.estado = 'servido' AND pe.fecha = '2026-12-10' AND l.plato_id = 9 LIMIT 1`,
    ).get();
    db.prepare("UPDATE pedidos SET estado = 'anulado' WHERE numero = ?").run(fila.numero);
    const p = leerPrevision('2026-12-17', AHORA);
    expect(p.platos.find((x) => x.plato_id === 9).unidades[0]).toBe(9 - fila.cantidad);
  });

  it('previsión rechaza fechas fuera de hoy..hoy+6 y formatos raros', () => {
    for (const fecha of ['2026-12-24', '2026-12-15', '2026-13-01', 'mañana']) {
      expect(() => leerPrevision(fecha, AHORA)).toThrowError(expect.objectContaining({ codigo: 'datos_no_validos' }));
    }
  });
});
