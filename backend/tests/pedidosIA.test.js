import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { crear, linea, sembrar } = await import('./ayuda.js');

const BICHOS = 'a mi hija los bichos con pinzas la mandan al hospital';
const respuestaIa = (alergenos) => ({ lineas: [{ linea: 0, modificaciones: [], alergenos, no_entendido: '' }] });

beforeEach(() => {
  sembrar();
  vi.mocked(pedirJson).mockReset();
});

describe('T9: con la IA simulada', () => {
  it.each([
    ['falla', null],
    ['devuelve cero alérgenos', respuestaIa([])],
  ])('si %s, el choque se mantiene', async (_, respuesta) => {
    pedirJson.mockResolvedValue(respuesta);
    const { body } = await crear([linea(7, 'alérgica al marisco')]);
    expect(body.requiere_aviso).toBe(true);
    expect(body.modo).toBe(respuesta ? 'ia' : 'diccionario');
  });

  it('lo que solo entiende la IA sale en rojo y en ámbar', async () => {
    pedirJson.mockResolvedValue(respuestaIa(['crustaceos']));
    const { body } = await crear([linea(7, BICHOS)]);
    expect(body.modo).toBe('ia');
    expect(body.lineas[0].detecciones).toEqual([
      { alergeno: 'crustaceos', origen: 'ia', texto: null, inicio: null, fin: null, corregida: false },
    ]);
    expect(body.lineas[0].avisos[0].tipo).toBe('ingrediente');
    expect(body.lineas[0].revisar).toBe(true);
  });

  it('con sin_ia no se llama a la IA', async () => {
    const { body } = await crear([linea(7, BICHOS)], { sin_ia: true });
    expect(pedirJson).not.toHaveBeenCalled();
    expect(body.requiere_aviso).toBe(false);
    expect(body.lineas[0].revisar).toBe(true);
  });
});
