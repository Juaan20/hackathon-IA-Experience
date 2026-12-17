import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { app, sembrar } = await import('./ayuda.js');
const request = (await import('supertest')).default;

const Q1 = '¿El arroz meloso de setas lleva marisco?';
const Q5 = '¿La tarta del día lleva frutos secos?';
const Q1_TEXTO = 'Arroz meloso de setas. La ficha indica crustáceos: fumet de gamba. La ficha no indica moluscos. Confírmalo con el personal.';

const preguntar = (body) => request(app).post('/api/asistente').send(body);

beforeEach(async () => {
  sembrar();
  pedirJson.mockReset();
  (await import('../src/ia.js')).iaConfigurada.mockReturnValue(true);
});

describe('POST /api/asistente con IA simulada', () => {
  it('con IA válida marca modo ia y mantiene la respuesta de la ficha', async () => {
    pedirJson.mockResolvedValue({ plato_id: 7, alergenos: ['crustaceos', 'moluscos'] });
    const { status, body } = await preguntar({ pregunta: Q1 });
    expect(status).toBe(200);
    expect(body).toEqual({
      tipo: 'alergenos',
      respuesta: Q1_TEXTO,
      plato_id: 7,
      alergenos: ['crustaceos', 'moluscos'],
      modo: 'ia',
    });
    expect(pedirJson).toHaveBeenCalledTimes(1);
  });

  it('la IA no recibe la ficha, solo platos con alias y los 14 códigos', async () => {
    pedirJson.mockResolvedValue({ plato_id: null, alergenos: [] });
    await preguntar({ pregunta: Q1 });
    const { usuario, sistema, esquema } = pedirJson.mock.calls[0][0];
    const enviado = JSON.parse(usuario);
    expect(enviado.platos.find((p) => p.id === 7)).toMatchObject({ id: 7, nombre: 'Arroz meloso de setas' });
    expect(enviado.alergenos).toHaveLength(14);
    for (const campo of ['ingredientes', 'trazas', 'ficha_revisada', 'coste_centimos', 'precio_centimos']) {
      expect(usuario).not.toContain(campo);
    }
    expect(sistema).toMatch(/No decidas si un plato es seguro/);
    expect(esquema.required).toEqual(['plato_id', 'alergenos']);
  });

  it('la IA añade un alérgeno que el diccionario no detecta', async () => {
    pedirJson.mockResolvedValue({ plato_id: 12, alergenos: ['leche'] });
    const { body } = await preguntar({ pregunta: '¿El pollo asado lleva caseína?' });
    expect(body.tipo).toBe('alergenos');
    expect(body.plato_id).toBe(12);
    expect(body.alergenos).toEqual(['leche']);
    expect(body.respuesta).toBe('Pollo asado con limón. La ficha no indica leche. Confírmalo con el personal.');
    expect(body.modo).toBe('ia');
  });

  it('la IA identifica un plato que el diccionario no encontró', async () => {
    pedirJson.mockResolvedValue({ plato_id: 5, alergenos: ['crustaceos'] });
    const { body } = await preguntar({ pregunta: '¿Las gambas llevan algo?' });
    expect(body.tipo).toBe('alergenos');
    expect(body.plato_id).toBe(5);
    expect(body.respuesta).toContain('Gambas al ajillo. La ficha indica crustáceos: gamba.');
    expect(body.modo).toBe('ia');
  });

  it('con ficha sin revisar no llama a la IA y respuesta es no_consta', async () => {
    const { body } = await preguntar({ pregunta: Q5 });
    expect(body).toEqual({
      tipo: 'no_consta',
      respuesta: 'No consta, pregunta en cocina.',
      plato_id: 14,
      alergenos: ['cacahuetes', 'frutos_cascara'],
      modo: 'diccionario',
    });
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('sin_ia no llama a la IA', async () => {
    const { body } = await preguntar({ pregunta: Q1, sin_ia: true });
    expect(body.modo).toBe('diccionario');
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('si la IA devuelve null o valores inválidos, sigue el diccionario', async () => {
    pedirJson.mockResolvedValue(null);
    const uno = await preguntar({ pregunta: Q1 });
    expect(uno.body.modo).toBe('diccionario');
    expect(uno.body.respuesta).toBe(Q1_TEXTO);

    pedirJson.mockResolvedValue({ plato_id: 999, alergenos: ['inventado', 'leche', 'leche'] });
    const dos = await preguntar({ pregunta: '¿El pollo asado lleva algo raro?' });
    expect(dos.body.modo).toBe('ia');
    expect(dos.body.alergenos).toEqual(['leche']);
    expect(dos.body.respuesta).toBe('Pollo asado con limón. La ficha no indica leche. Confírmalo con el personal.');
  });

  it('una pregunta general de la carta la contesta la IA con modo ia y tipo libre', async () => {
    pedirJson.mockResolvedValueOnce({ plato_id: null, alergenos: [] })
      .mockResolvedValueOnce({ respuesta: 'El plato más barato es el agua mineral.' });
    const { body } = await preguntar({ pregunta: '¿Cuál es el plato más barato?' });
    expect(body).toEqual({ tipo: 'libre', respuesta: 'El plato más barato es el agua mineral.', plato_id: null, alergenos: [], modo: 'ia' });
    expect(pedirJson).toHaveBeenCalledTimes(2);
  });

  it('si la respuesta libre contiene una palabra prohibida, se queda en no_consta', async () => {
    pedirJson.mockResolvedValueOnce({ plato_id: null, alergenos: [] })
      .mockResolvedValueOnce({ respuesta: 'Ese plato es seguro.' });
    const { body } = await preguntar({ pregunta: '¿Cuál me recomiendas?' });
    expect(body.tipo).toBe('no_consta');
    expect(body.respuesta).toBe('No consta, pregunta en cocina.');
  });

  it('con sin_ia no se pide respuesta libre a la IA', async () => {
    const { body } = await preguntar({ pregunta: '¿Cuál es el plato más barato?', sin_ia: true });
    expect(body.tipo).toBe('no_consta');
    expect(body.modo).toBe('diccionario');
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('con la clave de IA sin configurar responde en modo diccionario', async () => {
    const ia = await import('../src/ia.js');
    ia.iaConfigurada.mockReturnValue(false);
    const { body } = await preguntar({ pregunta: Q1 });
    expect(body.modo).toBe('diccionario');
    expect(pedirJson).not.toHaveBeenCalled();
  });
});
