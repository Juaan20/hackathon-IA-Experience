// Revisión de la IA (16/12): el diccionario determinista cubre grupos y alérgenos ocultos aunque no haya IA,
// y reconoce las frases de alergia en tercera persona y en plural. Solo añade avisos, nunca los quita.
import { describe, expect, it } from 'vitest';
import { decidir } from '../src/decidir.js';
import { analizarNota } from '../src/notas.js';

const detectados = (nota) => analizarNota(nota).detecciones.map((d) => d.alergeno).sort();

describe('diccionario ampliado (sin IA)', () => {
  it.each([
    ['mi hija no puede tomar nada que venga del mar, ni conchas', ['crustaceos', 'moluscos', 'pescado']],
    ['sin frutos del mar', ['crustaceos', 'moluscos', 'pescado']],
    ['sin salsa de soja', ['gluten', 'soja']],
    ['con kimchi aparte', ['crustaceos', 'pescado']],
    ['sin miso', ['soja']],
    ['sin rebozado', ['gluten']],
    ['sin alioli', ['huevos']],
    ['sin piñones ni pesto', ['frutos_cascara']],
    ['sin vinagre', ['sulfitos']],
  ])('«%s» → %j', (nota, esperados) => {
    expect(detectados(nota)).toEqual([...esperados].sort());
  });

  it('no confunde ingredientes parecidos: «pasta de sésamo» no es gluten', () => {
    expect(detectados('con pasta de sésamo')).toEqual(['sesamo']);
  });

  it.each([
    'mi hija no puede tomar marisco',
    'los niños no pueden comer gluten',
    'no podemos tomar lácteos',
    'mis padres no toleran la lactosa',
  ])('«%s» se entiende como alergia', (nota) => {
    expect(analizarNota(nota).tiene_alergia).toBe(true);
  });

  it('con alergia a «nada del mar», un plato de merluza da aviso de pescado', () => {
    const plato = { ingredientes: [{ nombre: 'merluza', alergenos: ['pescado'] }], trazas: [], ficha_revisada: true };
    const { requiere_aviso, avisos } = decidir([], [{ ...analizarNota('mi hija no puede tomar nada que venga del mar'), plato }]);
    expect(requiere_aviso).toBe(true);
    expect(avisos[0]).toContainEqual(expect.objectContaining({ alergeno: 'pescado' }));
  });
});
