import { describe, expect, it } from 'vitest';
import { decidir, necesitaRevisar } from '../src/decidir.js';
import { analizarNota } from '../src/notas.js';

const plato = { ingredientes: [], trazas: [], ficha_revisada: true };
const sinIdentificar = (nota) =>
  decidir([], [{ ...analizarNota(nota), plato }]).avisos[0].some((a) => a.tipo === 'alergia_sin_identificar');

describe('T11: los dos lados de las falsas alarmas', () => {
  it.each([
    ['mi novia es alérgica al marisco', ['crustaceos', 'moluscos'], null, false],
    ['sin cebolla porque es alérgica al marisco', ['crustaceos', 'moluscos'], null, false],
    ['mi niño no tolera la lactosa', ['leche'], null, false],
    ['soy alérgico al kiwi', [], 'kiwi', true],
    ['mi novia es alérgica al kiwi', [], 'kiwi', true],
    ['es alérgica al marisco y al kiwi', ['crustaceos', 'moluscos'], 'kiwi', true],
    ['sin gambas alérgico al kiwi', ['crustaceos'], 'kiwi', true],
    ['mi novio no es alérgico al marisco', ['crustaceos', 'moluscos'], 'no', false],
    ['sin cebolla no soy alérgico al gluten', ['gluten'], 'no', false],
    ['a mi hija los bichos con pinzas la mandan al hospital', [], 'bichos pinzas mandan hospital', false],
  ])('%s', (nota, detecta, resto, aviso) => {
    const analisis = analizarNota(nota);
    expect(analisis.detecciones.map((d) => d.alergeno)).toEqual(detecta);
    expect(analisis.sin_entender).toBe(resto);
    expect(sinIdentificar(nota)).toBe(aviso);
  });

  it.each(['nunca', 'tampoco'])('"%s" suelto se revisa', (palabra) => {
    expect(necesitaRevisar(analizarNota(palabra))).toBe(true);
  });
});

describe('palabras añadidas a la tabla 6.1', () => {
  it.each([
    ['sin parmesano', 'leche'],
    ['pacana', 'frutos_cascara'],
    ['kamut', 'gluten'],
  ])('"%s" detecta %s', (nota, alergeno) => {
    expect(analizarNota(nota).detecciones.map((d) => d.alergeno)).toContain(alergeno);
  });
});
