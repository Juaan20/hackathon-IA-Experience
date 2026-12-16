import { afterEach, describe, expect, it, vi } from 'vitest';
import { pedirJson } from '../src/ia.js';

const peticion = { sistema: 's', usuario: 'u', esquema: { type: 'object' } };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('ia.js con fetch simulado (no llama a Groq)', () => {
  it('sin clave no llama a nadie', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect(await pedirJson(peticion)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('pide json_schema estricto y devuelve el objeto', async () => {
    vi.stubEnv('IA_API_KEY', 'clave-falsa');
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: '{"a":1}' } }] }) });
    vi.stubGlobal('fetch', fetch);
    expect(await pedirJson(peticion)).toEqual({ a: 1 });
    const cuerpo = JSON.parse(fetch.mock.calls[0][1].body);
    expect(cuerpo.response_format).toMatchObject({ type: 'json_schema', json_schema: { strict: true } });
  });

  it.each([
    ['error HTTP', async () => ({ ok: false })],
    ['fallo de red', async () => { throw new Error('red'); }],
    ['JSON inválido', async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'no' } }] }) })],
  ])('devuelve null con %s', async (_, fetch) => {
    vi.stubEnv('IA_API_KEY', 'clave-falsa');
    vi.stubGlobal('fetch', fetch);
    expect(await pedirJson(peticion)).toBeNull();
  });
});
