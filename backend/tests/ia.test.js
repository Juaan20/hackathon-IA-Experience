import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ESQUEMA = { type: 'object', properties: { a: { type: 'integer' } } };
const NOTA = 'a mi hija los bichos con pinzas la mandan al hospital';

function respuesta(contenido, { status = 200, headers = {} } = {}) {
  return new Response(
    JSON.stringify({ choices: [{ message: { content: contenido } }] }),
    { status, headers },
  );
}

async function cargar() {
  vi.resetModules();
  return import('../src/ia.js');
}

const pedir = (ia) => ia.pedirJson({ sistema: 'sistema', usuario: NOTA, esquema: ESQUEMA });

beforeEach(() => {
  process.env.IA_API_KEY = 'clave-falsa';
  delete process.env.IA_MODELO;
  delete process.env.IA_TIMEOUT_MS;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
  process.env.IA_API_KEY = '';
});

describe('ia.js', () => {
  it('sin clave no llama a fetch y devuelve null', async () => {
    process.env.IA_API_KEY = '  ';
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();
    expect(ia.iaConfigurada()).toBe(false);
    expect(await pedir(ia)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('llamada válida devuelve el objeto y pide JSON estricto a temperature 0', async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta('{"a": 1}'));
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();
    expect(ia.iaConfigurada()).toBe(true);
    expect(await pedir(ia)).toEqual({ a: 1 });

    const [url, opciones] = fetch.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers.Authorization).toBe('Bearer clave-falsa');
    const body = JSON.parse(opciones.body);
    expect(body.model).toBe('openai/gpt-oss-20b');
    expect(body.temperature).toBe(0);
    expect(body.reasoning_effort).toBe('low');
    expect(body.response_format.type).toBe('json_schema');
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema).toEqual(ESQUEMA);
    expect(body.messages.map((m) => m.role)).toEqual(['system', 'user']);
  });

  it('otro modelo no lleva reasoning_effort', async () => {
    process.env.IA_MODELO = 'llama-3.3-70b-versatile';
    const fetch = vi.fn().mockResolvedValue(respuesta('{"a": 1}'));
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();
    await pedir(ia);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.model).toBe('llama-3.3-70b-versatile');
    expect(body).not.toHaveProperty('reasoning_effort');
  });

  it.each([['no es json'], ['[1, 2]'], ['null'], ['"texto"']])(
    'contenido %s devuelve null',
    async (contenido) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(contenido)));
      const ia = await cargar();
      expect(await pedir(ia)).toBeNull();
    },
  );

  it('respuesta sin choices devuelve null', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
    const ia = await cargar();
    expect(await pedir(ia)).toBeNull();
  });

  it('HTTP 500 devuelve null y no bloquea la siguiente llamada', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(respuesta('{}', { status: 500 }))
      .mockResolvedValueOnce(respuesta('{"a": 2}'));
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();
    expect(await pedir(ia)).toBeNull();
    expect(await pedir(ia)).toEqual({ a: 2 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('HTTP 429 devuelve null y corta las llamadas durante Retry-After', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn()
      .mockResolvedValueOnce(respuesta('{}', { status: 429, headers: { 'Retry-After': '30' } }))
      .mockResolvedValue(respuesta('{"a": 3}'));
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();

    expect(await pedir(ia)).toBeNull();
    expect(await pedir(ia)).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(30_000);
    expect(await pedir(ia)).toEqual({ a: 3 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('HTTP 401 corta las llamadas 300 s', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn()
      .mockResolvedValueOnce(respuesta('{}', { status: 401 }))
      .mockResolvedValue(respuesta('{"a": 4}'));
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();

    await pedir(ia);
    vi.advanceTimersByTime(299_000);
    expect(await pedir(ia)).toBeNull();
    vi.advanceTimersByTime(1_000);
    expect(await pedir(ia)).toEqual({ a: 4 });
  });

  it('tiempo agotado devuelve null', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn((url, { signal }) => new Promise((_, rechazar) => {
      signal.addEventListener('abort', () => rechazar(signal.reason));
    }));
    vi.stubGlobal('fetch', fetch);
    const ia = await cargar();

    const promesa = pedir(ia);
    await vi.advanceTimersByTimeAsync(3500);
    expect(await promesa).toBeNull();
  });

  it('error de red devuelve null', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const ia = await cargar();
    expect(await pedir(ia)).toBeNull();
  });

  it('no registra el contenido en consola', async () => {
    const espias = ['log', 'warn', 'error', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(respuesta(`{"nota": "${NOTA}"}`))
      .mockResolvedValueOnce(respuesta('roto', { status: 500 })));
    const ia = await cargar();
    await pedir(ia);
    await pedir(ia);
    for (const espia of espias) {
      for (const args of espia.mock.calls) {
        expect(args.join(' ')).not.toContain('bichos');
        expect(args.join(' ')).not.toContain('clave-falsa');
      }
    }
  });
});
