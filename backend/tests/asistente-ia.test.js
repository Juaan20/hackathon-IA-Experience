import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { esPreguntaEnIngles, extraerConIA, responderConIA, respuestaValida } = await import('../src/asistenteIA.js');

// Forma de leerCatalogo(db): la IA no debe recibir la ficha.
const plato = (id, nombre, alias) => ({
  id, nombre, alias, categoria: 'principales', descripcion: '', precio_centimos: 1000, coste_centimos: 300,
  ficha_revisada: true, ingredientes: [{ nombre: 'gamba', alergenos: ['crustaceos'] }], trazas: ['gluten'],
});
const PLATOS = [
  plato(5, 'Gambas al ajillo', ['gambas al ajillo']),
  plato(7, 'Arroz meloso de setas', ['arroz meloso de setas', 'arroz meloso', 'arroz']),
  plato(12, 'Pollo asado con limón', ['pollo asado con limon', 'pollo asado', 'pollo']),
];
const preguntar = (pregunta = '¿Las gambas llevan algo?') => extraerConIA({ pregunta, platos: PLATOS });

beforeEach(() => {
  pedirJson.mockReset();
});

describe('extraerConIA', () => {
  it('la IA recibe platos con id, nombre y alias y los 14 códigos, pero no la ficha', async () => {
    pedirJson.mockResolvedValue({ plato_id: null, alergenos: [] });
    await preguntar('¿El pollo asado lleva caseína?');
    const { usuario, sistema, esquema } = pedirJson.mock.calls[0][0];
    const enviado = JSON.parse(usuario);
    expect(enviado.pregunta).toBe('¿El pollo asado lleva caseína?');
    expect(enviado.platos[0]).toEqual({ id: 5, nombre: 'Gambas al ajillo', alias: ['gambas al ajillo'] });
    expect(enviado.alergenos).toHaveLength(14);
    for (const campo of ['ingredientes', 'trazas', 'ficha_revisada', 'coste_centimos', 'precio_centimos']) {
      expect(usuario).not.toContain(campo);
    }
    expect(sistema).toMatch(/No decidas si un plato es seguro/);
    expect(esquema.required).toEqual(['plato_id', 'alergenos']);
  });

  it('devuelve plato y alérgenos válidos', async () => {
    pedirJson.mockResolvedValue({ plato_id: 5, alergenos: ['crustaceos'] });
    expect(await preguntar()).toEqual({ plato_id: 5, alergenos: ['crustaceos'] });
  });

  it('una respuesta vacía también es válida', async () => {
    pedirJson.mockResolvedValue({ plato_id: null, alergenos: [] });
    expect(await preguntar()).toEqual({ plato_id: null, alergenos: [] });
  });

  it('descarta códigos inválidos, duplicados y plato_id inexistente, y ordena por anexo II', async () => {
    pedirJson.mockResolvedValue({ plato_id: 999, alergenos: ['moluscos', 'inventado', 'leche', 'leche', 7] });
    expect(await preguntar()).toEqual({ plato_id: null, alergenos: ['leche', 'moluscos'] });
  });

  it.each([['5'], [5.5], [true]])('plato_id %j no entero se descarta', async (plato_id) => {
    pedirJson.mockResolvedValue({ plato_id, alergenos: [] });
    expect((await preguntar()).plato_id).toBeNull();
  });

  it.each([[null], [{}], [{ plato_id: 5 }], [{ plato_id: 5, alergenos: 'leche' }]])(
    'si la IA devuelve %j, devuelve null',
    async (respuesta) => {
      pedirJson.mockResolvedValue(respuesta);
      expect(await preguntar()).toBeNull();
    },
  );
});

describe('responderConIA (preguntas generales de la carta)', () => {
  const MENU = { precio_centimos: 1450, descripcion: 'Pan y bebida', primeros: [5], segundos: [7], postres: [12] };

  it('devuelve la respuesta validada y manda la carta y el menú sin coste', async () => {
    pedirJson.mockResolvedValue({ respuesta: 'El plato más barato es Gambas al ajillo.' });
    const texto = await responderConIA({ pregunta: '¿Cuál es el plato más barato?', platos: PLATOS, menu: MENU });
    expect(texto).toBe('El plato más barato es Gambas al ajillo.');
    const { usuario, sistema, esquema } = pedirJson.mock.calls[0][0];
    const enviado = JSON.parse(usuario);
    expect(enviado.platos[0]).toMatchObject({ nombre: 'Gambas al ajillo', precio: '10,00', vegano: false, vegetariano: false, ficha_revisada: true });
    expect(enviado.menu).toEqual({
      descripcion: 'Pan y bebida', precio: '14,50',
      primeros: ['Gambas al ajillo'], segundos: ['Arroz meloso de setas'], postres: ['Pollo asado con limón'],
    });
    expect(usuario).not.toContain('coste_centimos');
    expect(sistema).toMatch(/Nunca digas que un plato es seguro/);
    expect(esquema.required).toEqual(['respuesta']);
  });

  it.each([
    ['null de la IA', null],
    ['sin texto', {}],
    ['vacía', { respuesta: '   ' }],
    ['demasiado larga', { respuesta: 'a'.repeat(501) }],
    ['dice seguro', { respuesta: 'Ese plato es seguro para ti.' }],
    ['dice sin alérgenos', { respuesta: 'Es un plato sin alérgenos.' }],
  ])('si la respuesta es %s, devuelve null', async (_, respuesta) => {
    pedirJson.mockResolvedValue(respuesta);
    expect(await responderConIA({ pregunta: '¿Qué me recomiendas?', platos: PLATOS })).toBeNull();
  });

  it('respuestaValida rechaza las palabras prohibidas', () => {
    expect(respuestaValida('La ensaladilla lleva atún.')).toBe(true);
    expect(respuestaValida('Es apta para celíacos.')).toBe(false);
    expect(respuestaValida('Es allergen-free.')).toBe(false);
  });

  it('detecta preguntas en inglés y manda idioma en al pedir la respuesta', async () => {
    expect(esPreguntaEnIngles('What is the cheapest dish?')).toBe(true);
    expect(esPreguntaEnIngles('Are there vegan options?')).toBe(true);
    expect(esPreguntaEnIngles('¿Cuál es el plato más barato?')).toBe(false);
    expect(esPreguntaEnIngles('¿Lleva leche la tarta de queso?')).toBe(false);
    pedirJson.mockResolvedValue({ respuesta: 'The cheapest dish is the mineral water.' });
    expect(await responderConIA({ pregunta: 'What is the cheapest dish?', platos: PLATOS })).toBe('The cheapest dish is the mineral water.');
    const { usuario, sistema } = pedirJson.mock.calls[0][0];
    const enviado = JSON.parse(usuario);
    expect(enviado.idioma).toBe('en');
    expect(sistema).toMatch(/campo idioma/);
  });

  it('con idioma preferido en, pide respuesta en inglés aunque la pregunta sea en español', async () => {
    pedirJson.mockResolvedValue({ respuesta: 'The cheapest dish is the mineral water.' });
    await responderConIA({ pregunta: '¿Cuál es el plato más barato?', platos: PLATOS, idiomaPreferido: 'en' });
    expect(JSON.parse(pedirJson.mock.calls[0][0].usuario).idioma).toBe('en');
  });
});
