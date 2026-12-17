import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { pedirJson } = await import('../src/ia.js');
const { construirPlantilla, limpiarCacheChat, responderChat } = await import('../src/chat.js');
const { consultarRentabilidad, leerHoy, leerPrevision, leerTendencia } = await import('../src/panel.js');
const { sembrar } = await import('../src/seed.js');

const AHORA = new Date('2026-12-16T10:00:00Z');
const PREGUNTA = '¿Qué producto me sale más rentable el martes?';
const CONSULTA_DEMO = { dia_semana: 2, orden: 'margen_total' };
let PLANTILLA;
const NO_ENTIENDE = 'Puedo decirte cómo va hoy, la previsión de mañana, qué categoría deja más o qué platos tienen más margen o se venden más, en general o un día de la semana.';
const euros = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fechaCorta = (fecha) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;

beforeEach(() => {
  sembrar(AHORA);
  pedirJson.mockReset();
  limpiarCacheChat();
  PLANTILLA = construirPlantilla({
    consulta: CONSULTA_DEMO,
    platos: consultarRentabilidad({ ...CONSULTA_DEMO, ahora: AHORA }).platos.slice(0, 3),
  });
});

describe('responderChat', () => {
  it('sin IA responde la pregunta de la demo con la plantilla y hasta 3 platos', async () => {
    const r = await responderChat({ pregunta: PREGUNTA, sinIa: true, ahora: AHORA });
    expect(r).toMatchObject({
      respuesta: PLANTILLA,
      consulta: { tipo: 'rentabilidad', dia_semana: 2, orden: 'margen_total' },
      modo: 'diccionario',
    });
    expect(r.platos).toHaveLength(3);
    expect(r.platos[0]).toMatchObject({ plato_id: 7, unidades: 44 });
    expect(r.contexto).toEqual([
      expect.stringMatching(/^Últimos 28 días \(/), 'Martes', 'Margen total',
    ]);
    expect(r.detalle).toHaveLength(3);
    expect(r.detalle[0]).toEqual({ nombre: 'Arroz meloso de setas', valor: '415,36 € · 44 unidades' });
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
    expect(r.consulta).toEqual({ tipo: 'rentabilidad', dia_semana: 2, orden: 'margen_total' });
    expect(r.respuesta).toBe(PLANTILLA);
    expect(r.modo).toBe('ia');
  });

  it('si la IA de interpretación devuelve valores inválidos, no entiende', async () => {
    pedirJson.mockResolvedValue({ dia_semana: 9, orden: 'raro' });
    const r = await responderChat({ pregunta: '¿Qué plato me conviene más los martes?', ahora: AHORA });
    expect(r).toEqual({ respuesta: NO_ENTIENDE, consulta: null, platos: [], contexto: [], detalle: [], modo: 'diccionario' });
    expect(pedirJson).toHaveBeenCalledTimes(1);
  });

  it('con dos días distintos no consulta ni llama a la IA', async () => {
    const r = await responderChat({ pregunta: '¿Qué es más rentable los martes y los viernes?', ahora: AHORA });
    expect(r).toEqual({ respuesta: NO_ENTIENDE, consulta: null, platos: [], contexto: [], detalle: [], modo: 'diccionario' });
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('sin orden ni día entendidos devuelve la ayuda', async () => {
    const r = await responderChat({ pregunta: 'Hola', sinIa: true, ahora: AHORA });
    expect(r).toEqual({ respuesta: NO_ENTIENDE, consulta: null, platos: [], contexto: [], detalle: [], modo: 'diccionario' });
  });

  it('«¿Cómo va hoy?» responde con las cifras de hoy sin llamar a la IA', async () => {
    const hoy = leerHoy(AHORA);
    const r = await responderChat({ pregunta: '¿Cómo va hoy?', ahora: AHORA });
    expect(r.consulta).toEqual({ tipo: 'hoy', fecha: '2026-12-16' });
    expect(r.modo).toBe('diccionario');
    expect(pedirJson).not.toHaveBeenCalled();
    expect(r.respuesta).toBe(
      `Hoy (16/12): ${hoy.pedidos} pedidos, ${euros.format(hoy.ventas_centimos / 100)} € de ventas (sin IVA) y ${euros.format(hoy.margen_centimos / 100)} € de margen.`,
    );
    expect(r.contexto).toEqual(['Hoy', '16/12']);
    expect(r.detalle.map((f) => f.nombre)).toEqual(['Ventas (sin IVA)', 'Margen', 'Pedidos']);
    expect(r.platos).toEqual([]);
  });

  it('«¿Cuánto vendí ayer?» usa el día anterior de la tendencia', async () => {
    const ayer = leerTendencia(AHORA).dias.at(-2);
    const r = await responderChat({ pregunta: '¿Cuánto vendí ayer?', ahora: AHORA });
    expect(r.consulta).toEqual({ tipo: 'ayer', fecha: ayer.fecha });
    expect(r.contexto[0]).toBe('Ayer');
    expect(r.contexto[1]).toBe(fechaCorta(ayer.fecha));
    expect(r.respuesta).toBe(
      `Ayer (${fechaCorta(ayer.fecha)}): ${ayer.pedidos} pedidos, ${euros.format(ayer.ventas_centimos / 100)} € de ventas (sin IVA) y ${euros.format(ayer.margen_centimos / 100)} € de margen.`,
    );
  });

  it('«¿Cómo va la semana?» suma los últimos 7 días', async () => {
    const ultimos = leerTendencia(AHORA).dias.slice(-7);
    const suma = (campo) => ultimos.reduce((s, d) => s + d[campo], 0);
    const r = await responderChat({ pregunta: '¿Cómo va la semana?', ahora: AHORA });
    expect(r.consulta).toEqual({ tipo: 'semana', desde: ultimos[0].fecha, hasta: ultimos.at(-1).fecha });
    expect(r.respuesta).toBe(
      `En los últimos 7 días (${fechaCorta(ultimos[0].fecha)}–${fechaCorta(ultimos.at(-1).fecha)}): ${suma('pedidos')} pedidos, ${euros.format(suma('ventas_centimos') / 100)} € de ventas (sin IVA) y ${euros.format(suma('margen_centimos') / 100)} € de margen.`,
    );
  });

  it('«¿Qué preparo mañana?» usa la previsión de mañana', async () => {
    const prevision = leerPrevision(null, AHORA);
    const r = await responderChat({ pregunta: '¿Qué preparo mañana?', ahora: AHORA });
    expect(r.consulta).toEqual({ tipo: 'prevision', fecha: prevision.fecha });
    expect(r.contexto).toEqual(['Mañana', 'jueves 17/12', 'Media de las 4 últimas semanas']);
    expect(r.respuesta).toMatch(/^Para mañana, jueves 17\/12, la previsión es preparar: /);
    expect(r.detalle[0].nombre).toBe(prevision.platos[0].nombre);
    expect(r.detalle).toHaveLength(3);
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('«¿Qué categoría vende más?» y «¿deja más margen?»', async () => {
    const categorias = leerTendencia(AHORA).categorias;
    const ventas = await responderChat({ pregunta: '¿Qué categoría vende más?', ahora: AHORA });
    expect(ventas.consulta).toEqual({ tipo: 'categoria', orden: 'ventas' });
    expect(ventas.contexto).toEqual(['Últimos 28 días', 'Por ventas']);
    expect(ventas.respuesta).toContain(`la categoría que más vende es ${categorias[0].nombre}`);
    expect(ventas.detalle).toHaveLength(3);

    const topMargen = [...categorias].sort((a, b) => b.margen_centimos - a.margen_centimos)[0];
    const margen = await responderChat({ pregunta: '¿Qué categoría deja más margen?', ahora: AHORA });
    expect(margen.consulta).toEqual({ tipo: 'categoria', orden: 'margen' });
    expect(margen.contexto).toEqual(['Últimos 28 días', 'Por margen']);
    expect(margen.respuesta).toContain(`la categoría con más margen es ${topMargen.nombre}`);
    expect(margen.detalle[0].nombre).toBe(topMargen.nombre);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('caché', () => {
  it('la misma pregunta repetida sale de caché y no vuelve a llamar a la IA', async () => {
    const redaccion = 'Los martes, el Arroz meloso de setas deja 415,36 € con 44 unidades.';
    pedirJson.mockResolvedValue({ respuesta: redaccion });
    const uno = await responderChat({ pregunta: PREGUNTA, ahora: AHORA });
    const dos = await responderChat({ pregunta: PREGUNTA, sinIa: false, ahora: AHORA });
    expect(uno.modo).toBe('ia');
    expect(dos).toEqual(uno);
    expect(pedirJson).toHaveBeenCalledTimes(1);
  });

  it('caduca a los 60 s', async () => {
    let momento = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => momento);
    pedirJson.mockResolvedValue({ respuesta: null });
    await responderChat({ pregunta: PREGUNTA, ahora: AHORA });
    expect(pedirJson).toHaveBeenCalledTimes(1);

    momento += 61_000;
    await responderChat({ pregunta: PREGUNTA, ahora: AHORA });
    expect(pedirJson).toHaveBeenCalledTimes(2);
  });

  it('separa sin_ia y no cachea entre preguntas distintas', async () => {
    pedirJson.mockResolvedValue({ respuesta: null });
    await responderChat({ pregunta: PREGUNTA, ahora: AHORA });
    await responderChat({ pregunta: PREGUNTA, sinIa: true, ahora: AHORA });
    expect(pedirJson).toHaveBeenCalledTimes(1); // sin_ia no llama a la IA
    await responderChat({ pregunta: '¿Qué platos se venden más?', ahora: AHORA });
    expect(pedirJson).toHaveBeenCalledTimes(2);
  });
});
