import { describe, expect, it } from 'vitest';
import { db } from '../src/db.js';
import { sembrar } from '../src/seed.js';

describe('T12: horas del seed', () => {
  // 08:00 y 14:00 de Madrid.
  it.each(['2026-12-16T07:00:00Z', '2026-12-16T13:00:00Z'])('con "ahora" = %s', (instante) => {
    const ahora = new Date(instante);
    sembrar(ahora);
    const ultimos = db.prepare('SELECT * FROM pedidos ORDER BY numero DESC LIMIT 11').all();
    expect(ultimos.every((p) => p.fecha === '2026-12-16' && new Date(p.enviado_en) <= ahora)).toBe(true);
    expect(db.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE fecha = '2026-12-16'").get().n).toBe(11);
    expect(ultimos.some((p) => p.mesa === 4 || p.requiere_aviso)).toBe(false);
  });
});
