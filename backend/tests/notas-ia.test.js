import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { completarConIA } = await import('../src/notasIA.js');

const det = (alergeno, texto, inicio) => ({
  alergeno, origen: 'diccionario', texto, inicio, fin: inicio + texto.length, corregida: false,
});

// "sin cebolla, es alérgica al marisco" analizada por el diccionario.
const analisisMarisco = () => ({
  modificaciones: ['sin cebolla'],
  detecciones: [det('crustaceos', 'marisco', 28), det('moluscos', 'marisco', 28)],
  sin_entender: null,
});
const vacio = () => ({ modificaciones: [], detecciones: [], sin_entender: null });

const linea = (nota, plato_id = 7) => ({ plato_id, cantidad: 1, nota });
const entradaIA = (linea, extra = {}) => ({ linea, modificaciones: [], alergenos: [], no_entendido: null, ...extra });

beforeEach(() => {
  pedirJson.mockReset();
});

describe('completarConIA', () => {
  it('sin ninguna nota no llama a la IA', async () => {
    const analisis = [vacio(), vacio(), vacio()];
    const r = await completarConIA({ lineas: [linea(''), linea('  '), linea('')], analisis });
    expect(pedirJson).not.toHaveBeenCalled();
    expect(r).toEqual({ analisis, modo: 'diccionario' });
  });

  it('con sinIa true no llama y no cambia el análisis', async () => {
    const analisis = [analisisMarisco()];
    const r = await completarConIA({ lineas: [linea('sin cebolla, es alérgica al marisco')], analisis, sinIa: true });
    expect(pedirJson).not.toHaveBeenCalled();
    expect(r).toEqual({ analisis: [analisisMarisco()], modo: 'diccionario' });
  });

  it('una sola llamada por pedido, solo con las líneas con nota y su índice original', async () => {
    pedirJson.mockResolvedValue({ lineas: [] });
    await completarConIA({
      lineas: [linea('sin cebolla'), linea(''), linea('poco hecho', 9)],
      analisis: [vacio(), vacio(), vacio()],
    });
    expect(pedirJson).toHaveBeenCalledTimes(1);
    const { usuario, esquema, sistema } = pedirJson.mock.calls[0][0];
    expect(JSON.parse(usuario)).toEqual({
      lineas: [{ linea: 0, nota: 'sin cebolla' }, { linea: 2, nota: 'poco hecho' }],
    });
    expect(esquema.properties.lineas.items.properties.alergenos.items.enum).toHaveLength(14);
    expect(sistema).toMatch(/No decidas si un plato es seguro/);
  });

  it('suma modificaciones y alérgenos sin duplicar', async () => {
    pedirJson.mockResolvedValue({
      lineas: [entradaIA(0, { modificaciones: ['Sin cebolla', 'extra de queso'], alergenos: ['crustaceos', 'leche'] })],
    });
    const r = await completarConIA({ lineas: [linea('sin cebolla, es alérgica al marisco')], analisis: [analisisMarisco()] });
    expect(r.modo).toBe('ia');
    expect(r.analisis[0].modificaciones).toEqual(['sin cebolla', 'extra de queso']);
    expect(r.analisis[0].detecciones).toEqual([
      det('crustaceos', 'marisco', 28),
      det('moluscos', 'marisco', 28),
      { alergeno: 'leche', origen: 'ia', texto: null, inicio: null, fin: null, corregida: false },
    ]);
  });

  it('los alérgenos nuevos de la IA van en orden del anexo II', async () => {
    pedirJson.mockResolvedValue({ lineas: [entradaIA(0, { alergenos: ['moluscos', 'gluten', 'leche'] })] });
    const r = await completarConIA({ lineas: [linea('nota')], analisis: [vacio()] });
    expect(r.analisis[0].detecciones.map((d) => d.alergeno)).toEqual(['gluten', 'leche', 'moluscos']);
  });

  it("el no_entendido de la IA se suma tras '; ' y nunca vacía el del diccionario", async () => {
    pedirJson.mockResolvedValue({ lineas: [entradaIA(0, { no_entendido: 'algo raro' }), entradaIA(1, { no_entendido: 'algo raro' })] });
    const r = await completarConIA({
      lineas: [linea('kiwi'), linea('otra')],
      analisis: [{ ...vacio(), sin_entender: 'kiwi' }, vacio()],
    });
    expect(r.analisis[0].sin_entender).toBe('kiwi; algo raro');
    expect(r.analisis[1].sin_entender).toBe('algo raro');
  });

  it('no duplica el no_entendido si coincide con el del diccionario', async () => {
    pedirJson.mockResolvedValue({ lineas: [entradaIA(0, { no_entendido: 'kiwi' })] });
    const r = await completarConIA({ lineas: [linea('kiwi')], analisis: [{ ...vacio(), sin_entender: 'kiwi' }] });
    expect(r.analisis[0].sin_entender).toBe('kiwi');
  });

  it('un no_entendido de la IA vacío o null no cambia nada', async () => {
    pedirJson.mockResolvedValue({ lineas: [entradaIA(0, { no_entendido: '  ' })] });
    const r = await completarConIA({ lineas: [linea('kiwi')], analisis: [{ ...vacio(), sin_entender: 'kiwi' }] });
    expect(r.analisis[0].sin_entender).toBe('kiwi');
  });

  it('descarta códigos inválidos, líneas inexistentes, sin nota, duplicadas y entradas mal formadas', async () => {
    pedirJson.mockResolvedValue({
      lineas: [
        entradaIA(99, { alergenos: ['gluten'] }),
        entradaIA(1, { alergenos: ['gluten'] }), // la línea 1 no tiene nota
        { linea: 0, modificaciones: ['extra de pan'] }, // sin alergenos: mal formada, se descarta entera
        entradaIA(0, { modificaciones: ['', '  ', 42], alergenos: ['inventado', 'leche', 'leche'] }),
        entradaIA(0, { alergenos: ['huevos'] }), // duplicada: se queda la primera
        null,
        'texto',
        entradaIA('0', { alergenos: ['soja'] }),
      ],
    });
    const r = await completarConIA({ lineas: [linea('nota'), linea('')], analisis: [vacio(), vacio()] });
    expect(r.modo).toBe('ia');
    expect(r.analisis[0].modificaciones).toEqual([]);
    expect(r.analisis[0].detecciones).toEqual([
      { alergeno: 'leche', origen: 'ia', texto: null, inicio: null, fin: null, corregida: false },
    ]);
    expect(r.analisis[1]).toEqual(vacio());
  });

  it('con dos entradas válidas para la misma línea se queda la primera', async () => {
    pedirJson.mockResolvedValue({
      lineas: [entradaIA(0), entradaIA(0, { alergenos: ['huevos'] })],
    });
    const r = await completarConIA({ lineas: [linea('nota')], analisis: [vacio()] });
    expect(r.analisis[0].detecciones).toEqual([]);
  });

  it.each([[null], [[]], [{}], [{ lineas: 'no' }]])(
    'si la IA devuelve %j, se queda el diccionario y modo diccionario',
    async (respuesta) => {
      pedirJson.mockResolvedValue(respuesta);
      const r = await completarConIA({ lineas: [linea('sin cebolla, es alérgica al marisco')], analisis: [analisisMarisco()] });
      expect(r).toEqual({ analisis: [analisisMarisco()], modo: 'diccionario' });
    },
  );

  it('si la IA devuelve cero alérgenos, el diccionario se mantiene y modo ia', async () => {
    pedirJson.mockResolvedValue({ lineas: [entradaIA(0)] });
    const r = await completarConIA({ lineas: [linea('sin cebolla, es alérgica al marisco')], analisis: [analisisMarisco()] });
    expect(r).toEqual({ analisis: [analisisMarisco()], modo: 'ia' });
  });

  it('la nota de los bichos con pinzas: la IA aporta crustáceos', async () => {
    pedirJson.mockResolvedValue({ lineas: [entradaIA(0, { alergenos: ['crustaceos'] })] });
    const r = await completarConIA({
      lineas: [linea('a mi hija los bichos con pinzas la mandan al hospital')],
      analisis: [{ ...vacio(), sin_entender: 'bichos pinzas mandan hospital' }],
    });
    expect(r.modo).toBe('ia');
    expect(r.analisis[0].detecciones).toEqual([
      { alergeno: 'crustaceos', origen: 'ia', texto: null, inicio: null, fin: null, corregida: false },
    ]);
    expect(r.analisis[0].sin_entender).toBe('bichos pinzas mandan hospital');
  });

  it('no muta las líneas ni el análisis de entrada', async () => {
    pedirJson.mockResolvedValue({
      lineas: [entradaIA(0, { modificaciones: ['extra de queso'], alergenos: ['leche'], no_entendido: 'x' })],
    });
    const lineas = [linea('sin cebolla, es alérgica al marisco')];
    const analisis = [analisisMarisco()];
    const r = await completarConIA({ lineas, analisis });
    expect(lineas).toEqual([linea('sin cebolla, es alérgica al marisco')]);
    expect(analisis).toEqual([analisisMarisco()]);
    expect(r.analisis[0]).not.toBe(analisis[0]);
  });
});
