import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { extraerConIA } = await import('../src/asistenteIA.js');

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
