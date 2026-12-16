import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { responderChat } = await import('../src/chat.js');
const { sembrar } = await import('../src/seed.js');

const AHORA = new Date('2026-12-16T10:00:00Z');
const PREGUNTA = '¿Qué producto me sale más rentable el martes?';
const PLANTILLA = 'Los martes de los últimos 28 días, el plato con más margen total es Arroz meloso de setas: 415,36 € con 44 unidades.';
const NO_ENTIENDE = 'Puedo decirte qué platos dejan más margen o se venden más, en general o un día de la semana.';

beforeEach(() => {
  sembrar(AHORA);
  pedirJson.mockReset();
});

describe('responderChat', () => {
  it('sin IA responde la pregunta de la demo con la plantilla y hasta 3 platos', async () => {
    const r = await responderChat({ pregunta: PREGUNTA, sinIa: true, ahora: AHORA });
    expect(r).toEqual({
      respuesta: PLANTILLA,
      consulta: { dia_semana: 2, orden: 'margen_total' },
      platos: expect.arrayContaining([expect.objectContaining({ plato_id: 7, unidades: 44 })]),
      modo: 'diccionario',
    });
    expect(r.platos).toHaveLength(3);
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('con IA acepta la redacción si mantiene plato y cifras de la plantilla', async () => {
    const redaccion = 'Los martes, el Arroz meloso de setas deja 415,36 € con 44 unidades.';
    pedirJson.mockResolvedValue({ respuesta: redaccion });
    const r = await responderChat({ pregunta: PREGUNTA, ahora: AHORA });
    expect(r.respuesta).toBe(redaccion);
    expect(r.modo).toBe('ia');
    expect(pedirJson).toHaveBeenCalledTimes(1);
    expect(pedirJson.mock.calls[0][0].sistema).toMatch(/Reescribe la frase/);
  });

  it('si la redacción inventa cifras o cambia el plato, usa la plantilla', async () => {
    for (const respuesta of [
      'De 3 platos, el Arroz meloso de setas gana: 415,36 € con 44 unidades.',
      'El Entrecot con patatas: 415,36 € con 44 unidades.',
      'Seguro: el Arroz meloso de setas deja 415,36 € con 44 unidades.',
    ]) {
      pedirJson.mockReset().mockResolvedValue({ respuesta });
      const r = await responderChat({ pregunta: PREGUNTA, ahora: AHORA });
      expect(r.respuesta).toBe(PLANTILLA);
      expect(r.modo).toBe('diccionario');
    }
  });

  it('la IA completa la interpretación cuando el diccionario no tiene orden', async () => {
    pedirJson
      .mockResolvedValueOnce({ dia_semana: 2, orden: 'margen_total' })
      .mockResolvedValueOnce(null);
    const r = await responderChat({ pregunta: '¿Qué plato me conviene más los martes?', ahora: AHORA });
    expect(pedirJson).toHaveBeenCalledTimes(2);
    expect(r.consulta).toEqual({ dia_semana: 2, orden: 'margen_total' });
    expect(r.respuesta).toBe(PLANTILLA);
    expect(r.modo).toBe('ia');
  });

  it('si la IA de interpretación devuelve valores inválidos, no entiende', async () => {
    pedirJson.mockResolvedValue({ dia_semana: 9, orden: 'raro' });
    const r = await responderChat({ pregunta: '¿Qué plato me conviene más los martes?', ahora: AHORA });
    expect(r).toEqual({ respuesta: NO_ENTIENDE, consulta: null, platos: [], modo: 'diccionario' });
    expect(pedirJson).toHaveBeenCalledTimes(1);
  });

  it('con dos días distintos no consulta ni llama a la IA', async () => {
    const r = await responderChat({ pregunta: '¿Qué es más rentable los martes y los viernes?', ahora: AHORA });
    expect(r).toEqual({ respuesta: NO_ENTIENDE, consulta: null, platos: [], modo: 'diccionario' });
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('sin orden ni día entendidos devuelve la ayuda', async () => {
    const r = await responderChat({ pregunta: 'Hola', sinIa: true, ahora: AHORA });
    expect(r).toEqual({ respuesta: NO_ENTIENDE, consulta: null, platos: [], modo: 'diccionario' });
  });
});
