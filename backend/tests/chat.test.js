import { describe, expect, it } from 'vitest';
import { construirPlantilla, interpretarConDiccionario, validarRedaccion } from '../src/chat.js';

const ARROZ = {
  plato_id: 7,
  nombre: 'Arroz meloso de setas',
  unidades: 44,
  ventas_centimos: 60016,
  margen_unidad_centimos: 944,
  margen_total_centimos: 41536,
};
const PLANTILLA_MARTES = 'Los martes de los últimos 28 días, el plato con más margen total es Arroz meloso de setas: 415,36 € con 44 unidades.';

describe('interpretarConDiccionario', () => {
  it.each([
    ['¿Qué producto me sale más rentable el martes?', { tipo: 'rentabilidad', dia_semana: 2, orden: 'margen_total', ambiguo: false }],
    ['¿Qué platos se venden más los viernes?', { tipo: 'rentabilidad', dia_semana: 5, orden: 'unidades', ambiguo: false }],
    ['¿Qué deja más margen por unidad?', { tipo: 'rentabilidad', dia_semana: null, orden: 'margen_unidad', ambiguo: false }],
    ['¿Qué es más rentable por unidad los lunes?', { tipo: 'rentabilidad', dia_semana: 1, orden: 'margen_unidad', ambiguo: false }],
    ['¿QUÉ SE VENDE MÁS EL SÁBADO?', { tipo: 'rentabilidad', dia_semana: 6, orden: 'unidades', ambiguo: false }],
    ['¿Qué deja más beneficio los domingos?', { tipo: 'rentabilidad', dia_semana: 0, orden: 'margen_total', ambiguo: false }],
    ['¿Cuál es el más vendido el miércoles?', { tipo: 'rentabilidad', dia_semana: 3, orden: 'unidades', ambiguo: false }],
    ['¿Abrimos el martes?', { tipo: 'rentabilidad', dia_semana: 2, orden: null, ambiguo: false }],
    ['Hola', { tipo: 'rentabilidad', dia_semana: null, orden: null, ambiguo: false }],
  ])('%s', (pregunta, esperado) => {
    expect(interpretarConDiccionario(pregunta)).toEqual(esperado);
  });

  it.each([
    ['¿Cómo va hoy?', { tipo: 'hoy', ambiguo: false }],
    ['¿Cuánto he vendido hoy?', { tipo: 'hoy', ambiguo: false }],
    ['¿Cuánto vendí ayer?', { tipo: 'ayer', ambiguo: false }],
    ['¿Cómo va la semana?', { tipo: 'semana', ambiguo: false }],
    ['¿Cuánto he vendido los últimos 7 días?', { tipo: 'semana', ambiguo: false }],
    ['¿Qué preparo mañana?', { tipo: 'prevision', ambiguo: false }],
    ['¿Cuál es la previsión?', { tipo: 'prevision', ambiguo: false }],
    ['¿Qué categoría deja más margen?', { tipo: 'categoria', orden: 'margen', ambiguo: false }],
    ['¿Qué categoría vende más?', { tipo: 'categoria', orden: 'ventas', ambiguo: false }],
  ])('%s', (pregunta, esperado) => {
    expect(interpretarConDiccionario(pregunta)).toEqual(esperado);
  });

  it('«por la mañana» no es la previsión de mañana', () => {
    expect(interpretarConDiccionario('¿Qué se vende más por la mañana?').tipo).toBe('rentabilidad');
  });

  it('«la semana pasada» no se responde como últimos 7 días', () => {
    expect(interpretarConDiccionario('¿Cuánto vendí la semana pasada?').tipo).toBe('no_entendido');
  });

  it('dos días distintos es ambiguo', () => {
    expect(interpretarConDiccionario('¿Qué es más rentable los martes y los viernes?'))
      .toMatchObject({ tipo: 'rentabilidad', dia_semana: null, ambiguo: true });
  });

  it('el mismo día repetido no es ambiguo', () => {
    expect(interpretarConDiccionario('¿El martes, qué es rentable el martes?'))
      .toEqual({ tipo: 'rentabilidad', dia_semana: 2, orden: 'margen_total', ambiguo: false });
  });

  it('no confunde palabras que contienen un día', () => {
    expect(interpretarConDiccionario('¿Qué es rentable en la martesana?').dia_semana).toBeNull();
  });
});

describe('construirPlantilla', () => {
  it('margen_total con día', () => {
    expect(construirPlantilla({ consulta: { dia_semana: 2, orden: 'margen_total' }, platos: [ARROZ] }))
      .toBe(PLANTILLA_MARTES);
  });

  it('sin día', () => {
    expect(construirPlantilla({ consulta: { dia_semana: null, orden: 'margen_total' }, platos: [ARROZ] }))
      .toBe('En los últimos 28 días, el plato con más margen total es Arroz meloso de setas: 415,36 € con 44 unidades.');
  });

  it('margen_unidad', () => {
    expect(construirPlantilla({ consulta: { dia_semana: 2, orden: 'margen_unidad' }, platos: [ARROZ] }))
      .toBe('Los martes de los últimos 28 días, el plato con más margen por unidad es Arroz meloso de setas: 9,44 € por unidad y 44 unidades.');
  });

  it('unidades', () => {
    expect(construirPlantilla({ consulta: { dia_semana: 2, orden: 'unidades' }, platos: [ARROZ] }))
      .toBe('Los martes de los últimos 28 días, el plato más vendido es Arroz meloso de setas: 44 unidades y 415,36 € de margen total.');
  });

  it('sábados y domingos en plural', () => {
    expect(construirPlantilla({ consulta: { dia_semana: 6, orden: 'margen_total' }, platos: [ARROZ] }))
      .toMatch(/^Los sábados de/);
    expect(construirPlantilla({ consulta: { dia_semana: 0, orden: 'margen_total' }, platos: [ARROZ] }))
      .toMatch(/^Los domingos de/);
  });

  it('1 unidad en singular', () => {
    const uno = { ...ARROZ, unidades: 1, margen_total_centimos: 944 };
    expect(construirPlantilla({ consulta: { dia_semana: null, orden: 'margen_total' }, platos: [uno] }))
      .toBe('En los últimos 28 días, el plato con más margen total es Arroz meloso de setas: 9,44 € con 1 unidad.');
  });

  it('con más platos nombra al primero y añade el segundo y el tercero', () => {
    const segundo = { ...ARROZ, plato_id: 9, nombre: 'Entrecot con patatas', unidades: 20, margen_total_centimos: 21000 };
    const tercero = { ...ARROZ, plato_id: 12, nombre: 'Pollo asado con limón', unidades: 10, margen_total_centimos: 8000 };
    expect(construirPlantilla({ consulta: { dia_semana: 2, orden: 'margen_total' }, platos: [ARROZ, segundo, tercero] }))
      .toBe(`${PLANTILLA_MARTES} Le siguen Entrecot con patatas (210,00 € con 20 unidades) y Pollo asado con limón (80,00 € con 10 unidades).`);
  });

  it('sin platos', () => {
    expect(construirPlantilla({ consulta: { dia_semana: 2, orden: 'margen_total' }, platos: [] }))
      .toBe('No hay ventas en los últimos 28 días con esos datos.');
  });
});

describe('validarRedaccion', () => {
  const validar = (texto) => validarRedaccion(texto, PLANTILLA_MARTES, ARROZ.nombre);

  it('acepta la misma frase', () => {
    expect(validar(PLANTILLA_MARTES)).toBe(true);
  });

  it('acepta una paráfrasis con los mismos números aunque omita el 28', () => {
    expect(validar('Los martes, lo que más margen te deja es el Arroz meloso de setas: 44 unidades y 415,36 €.')).toBe(true);
  });

  it.each([
    ['añade una cifra', 'Arroz meloso de setas es el mejor de 3 platos: 415,36 € con 44 unidades.'],
    ['cambia una cifra', 'Arroz meloso de setas: 415,36 € con 45 unidades.'],
    ['escribe el decimal con punto', 'Arroz meloso de setas: 415.36 € con 44 unidades.'],
    ['cambia el plato', 'Los martes, el plato con más margen total es Entrecot con patatas: 415,36 € con 44 unidades.'],
    ['dice seguro', 'Seguro que el Arroz meloso de setas es tu mejor plato: 415,36 € con 44 unidades.'],
    ['dice apta', 'Arroz meloso de setas, opción apta: 415,36 € con 44 unidades.'],
    ['no tiene números', 'El Arroz meloso de setas es el que más margen deja.'],
    ['está vacía', '   '],
    ['no es texto', null],
  ])('rechaza si %s', (_, texto) => {
    expect(validar(texto)).toBe(false);
  });

  it('rechaza más de 500 caracteres', () => {
    expect(validar(`${PLANTILLA_MARTES} ${'a'.repeat(500)}`)).toBe(false);
  });

  it('entiende miles con punto', () => {
    const plantilla = 'En los últimos 28 días, el plato con más margen total es Entrecot con patatas: 12.345,67 € con 1.200 unidades.';
    expect(validarRedaccion('Entrecot con patatas: 12.345,67 € y 1.200 unidades.', plantilla, 'Entrecot con patatas')).toBe(true);
    expect(validarRedaccion('Entrecot con patatas: 12.345,68 € y 1.200 unidades.', plantilla, 'Entrecot con patatas')).toBe(false);
  });
});
