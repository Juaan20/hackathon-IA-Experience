import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function cargar() {
  vi.resetModules();
  return (await import('../src/limite.js')).permitirIA;
}

const req = (ip) => ({ ip });
const llamar = (permitirIA, ip, veces) => Array.from({ length: veces }, () => permitirIA(req(ip)));

beforeEach(() => {
  vi.useFakeTimers();
  delete process.env.LIMITE_IA_POR_MINUTO;
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.LIMITE_IA_POR_MINUTO;
});

describe('permitirIA', () => {
  it('permite hasta el máximo dentro de la misma ventana: 8 llamadas por defecto', async () => {
    const permitirIA = await cargar();
    expect(llamar(permitirIA, '1.1.1.1', 8)).toEqual(Array(8).fill(true));
  });

  it('bloquea la novena llamada de la misma IP', async () => {
    const permitirIA = await cargar();
    llamar(permitirIA, '1.1.1.1', 8);
    expect(permitirIA(req('1.1.1.1'))).toBe(false);
    expect(permitirIA(req('1.1.1.1'))).toBe(false);
  });

  it('otra IP distinta sigue teniendo cupo', async () => {
    const permitirIA = await cargar();
    llamar(permitirIA, '1.1.1.1', 9);
    expect(permitirIA(req('2.2.2.2'))).toBe(true);
  });

  it('pasados 60 s vuelve a permitir', async () => {
    const permitirIA = await cargar();
    llamar(permitirIA, '1.1.1.1', 9);
    vi.advanceTimersByTime(59_999);
    expect(permitirIA(req('1.1.1.1'))).toBe(false);
    vi.advanceTimersByTime(1);
    expect(permitirIA(req('1.1.1.1'))).toBe(true);
  });

  it('LIMITE_IA_POR_MINUTO=0 desactiva el límite', async () => {
    process.env.LIMITE_IA_POR_MINUTO = '0';
    const permitirIA = await cargar();
    expect(llamar(permitirIA, '1.1.1.1', 50).every(Boolean)).toBe(true);
  });

  it('respeta otro máximo', async () => {
    process.env.LIMITE_IA_POR_MINUTO = '2';
    const permitirIA = await cargar();
    expect(llamar(permitirIA, '1.1.1.1', 3)).toEqual([true, true, false]);
  });

  it('sin req.ip comparte el cupo "sin-ip"', async () => {
    const permitirIA = await cargar();
    llamar(permitirIA, undefined, 8);
    expect(permitirIA({})).toBe(false);
  });
});
