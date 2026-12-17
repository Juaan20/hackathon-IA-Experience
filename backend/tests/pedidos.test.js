import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/db.js';
import { app, cocina, confirmar, crear, enviar, linea, pasarA, sembrar, visto } from './ayuda.js';

beforeEach(() => sembrar());

describe('pedidos', () => {
  it('T1: la nota de la demo da el Pedido de 7.3', async () => {
    const { status, body } = await crear([linea(7, 'sin cebolla, es alérgica al marisco')]);
    expect(status).toBe(201);
    const deteccion = (alergeno) => ({ alergeno, origen: 'diccionario', texto: 'marisco', inicio: 28, fin: 35, corregida: false });
    expect(body).toEqual({
      codigo: expect.any(String), numero: expect.any(Number), mesa: 4, estado: 'borrador', estado_barra: null,
      creado_en: expect.any(String), enviado_en: null, aviso_visto_en: null, requiere_aviso: true,
      modo: 'diccionario', total_centimos: 1500, alergenos_marcados: [], alergenos_activos: ['crustaceos', 'moluscos'],
      lineas: [{
        id: expect.any(Number), plato_id: 7, nombre: 'Arroz meloso de setas', cantidad: 1, precio_centimos: 1500,
        nota: 'sin cebolla, es alérgica al marisco', modificaciones: ['sin cebolla'],
        detecciones: [deteccion('crustaceos'), deteccion('moluscos')], sin_entender: null, revisar: false,
        avisos: [{ tipo: 'ingrediente', alergeno: 'crustaceos', ingredientes: ['fumet de gamba'], mensaje: 'La ficha indica crustáceos: fumet de gamba.' }],
        menu_dia: false, destino: 'cocina',
      }],
    });
  });

  it('T2: "sin queso" con leche marcada mantiene el aviso', async () => {
    const { body } = await crear([linea(10, 'sin queso')], { alergenos_marcados: ['leche'] });
    expect(body.lineas[0].modificaciones).toEqual(['sin queso']);
    expect(body.lineas[0].avisos.map((a) => a.alergeno)).toEqual(['leche']);
  });

  it('T3: "no soy alérgico al gluten" se corrige y llega a cocina para revisar', async () => {
    const { body } = await crear([linea(10, 'No soy alérgico al gluten')]);
    expect(body.requiere_aviso).toBe(true);
    const corregido = await request(app)
      .put(`/api/pedidos/${body.codigo}/correcciones`)
      .send({ correcciones: [{ linea_id: body.lineas[0].id, alergeno: 'gluten' }] });
    expect(corregido.body.requiere_aviso).toBe(false);
    expect(corregido.body.lineas[0].revisar).toBe(true);
    await confirmar(body.codigo, false);
    const comanda = (await cocina()).body.pedidos.find((p) => p.codigo === body.codigo);
    expect(comanda.lineas[0]).toMatchObject({ nota: 'No soy alérgico al gluten', revisar: true });
    expect(comanda.lineas[0].detecciones[0].corregida).toBe(true);
  });

  it('T4: corregir un alérgeno marcado da 409 y el aviso sigue', async () => {
    const { body } = await crear([linea(10, 'sin queso')], { alergenos_marcados: ['leche'] });
    const res = await request(app)
      .put(`/api/pedidos/${body.codigo}/correcciones`)
      .send({ correcciones: [{ linea_id: body.lineas[0].id, alergeno: 'leche' }] });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('alergeno_marcado');
    expect((await request(app).get(`/api/pedidos/${body.codigo}`)).body.requiere_aviso).toBe(true);
  });

  it('T5: tarta del día con una alergia activa da no_consta', async () => {
    db.prepare('UPDATE platos SET agotado = 0 WHERE id = 14').run(); // el seed la deja agotada (F29)
    const { body } = await crear([linea(14)], { alergenos_marcados: ['gluten'] });
    expect(body.lineas[0].avisos).toEqual([
      { tipo: 'no_consta', alergeno: 'gluten', ingredientes: [], mensaje: 'Gluten: no consta, pregunta en cocina.' },
    ]);
  });

  it('T6: la alergia de una línea avisa en otra', async () => {
    const { body } = await crear([linea(12, 'es alérgica al marisco'), linea(5)]);
    expect(body.lineas[1].avisos.map((a) => a.alergeno)).toEqual(['crustaceos']);
  });

  it('T7: transiciones, 409 y repeticiones', async () => {
    const { body } = await crear([linea(7, 'alérgica al marisco')]);
    const c = body.codigo;
    expect((await pasarA(c, 'preparando')).status).toBe(404); // un borrador no existe para cocina
    expect((await confirmar(c, false)).body.codigo).toBe('aviso_sin_aceptar');
    expect((await confirmar(c)).body.estado).toBe('recibido');
    expect((await confirmar(c)).status).toBe(200);
    expect((await pasarA(c, 'quemado')).status).toBe(400);
    expect((await pasarA(c, 'preparando')).body.codigo).toBe('aviso_sin_ver');
    expect((await pasarA(c, 'anulado')).body.codigo).toBe('aviso_sin_ver');
    expect((await pasarA(c, 'listo')).body.codigo).toBe('transicion_no_valida');
    const primero = (await visto(c)).body.aviso_visto_en;
    expect((await visto(c)).body.aviso_visto_en).toBe(primero);
    expect((await pasarA(c, 'preparando')).body.estado).toBe('preparando');
    expect((await pasarA(c, 'preparando')).status).toBe(200);
    expect((await pasarA(c, 'anulado')).body.estado).toBe('anulado');
    expect((await pasarA(c, 'anulado')).status).toBe(200);
    expect((await confirmar(c)).body.estado).toBe('anulado');
    expect((await pasarA(c, 'recibido')).body.codigo).toBe('transicion_no_valida');

    const desdeRecibido = await enviar([linea(7, 'alérgica al marisco')]);
    await visto(desdeRecibido);
    expect((await pasarA(desdeRecibido, 'anulado')).body.estado).toBe('anulado');

    const normal = await enviar([linea(12)]);
    expect((await visto(normal)).body.codigo).toBe('sin_aviso');
    await pasarA(normal, 'preparando');
    expect((await pasarA(normal, 'listo')).body.estado).toBe('listo');
    expect((await pasarA(normal, 'anulado')).body.codigo).toBe('transicion_no_valida');
    expect((await pasarA(normal, 'servido')).body.estado).toBe('servido');
    expect((await pasarA(normal, 'anulado')).body.codigo).toBe('transicion_no_valida');
  });

  it('T8: las rutas con clave dan 401 y la carta no contiene el coste', async () => {
    const rutas = [
      request(app).get('/api/cocina/pedidos'),
      request(app).post('/api/cocina/pedidos/x/aviso-visto'),
      request(app).patch('/api/cocina/pedidos/x').send({ estado: 'listo' }),
      request(app).post('/api/demo/reiniciar').send({ confirmar: true }),
    ];
    for (const res of await Promise.all(rutas)) {
      expect(res.status).toBe(401);
      expect(res.body.codigo).toBe('clave_incorrecta');
    }
    const carta = await request(app).get('/api/carta');
    expect(carta.body.platos).toHaveLength(20);
    expect(carta.body.alergenos).toHaveLength(14);
    expect(carta.text).not.toContain('coste');
  });

  it('T13: orden de cocina', async () => {
    const roja1 = await enviar([linea(7, 'alérgica al marisco')]);
    const roja2 = await enviar([linea(7, 'alérgica al marisco')]);
    const orden = async () => (await cocina()).body.pedidos.map((p) => p.codigo);
    expect((await orden()).slice(0, 2)).toEqual([roja1, roja2]); // antes que las del seed, más antiguas
    await visto(roja1);
    expect((await orden()).slice(0, 2)).toEqual([roja2, roja1]);
  });

  it('T14: segunda ronda con la alergia recordada', async () => {
    const marcados = { alergenos_marcados: ['crustaceos', 'moluscos'] };
    expect((await crear([linea(5)], marcados)).body.requiere_aviso).toBe(true);
    const pollo = (await crear([linea(12)], marcados)).body;
    expect(pollo.requiere_aviso).toBe(false);
    expect(pollo.alergenos_activos).toEqual(['crustaceos', 'moluscos']);
    expect(pollo.lineas[0]).toMatchObject({ detecciones: [], avisos: [] });
  });

  it('T15: los anulados salen de cocina pero se pueden consultar', async () => {
    const c = await enviar([linea(7, 'alérgica al marisco')]);
    await visto(c);
    await pasarA(c, 'anulado');
    expect((await cocina()).body.pedidos.map((p) => p.codigo)).not.toContain(c);
    expect((await request(app).get(`/api/pedidos/${c}`)).body.estado).toBe('anulado');
  });

  it('errores comunes del contrato', async () => {
    expect((await request(app).get('/api/nada')).body.codigo).toBe('ruta_no_encontrada');
    expect((await request(app).post('/api/pedidos').type('json').send('{mal')).body.codigo).toBe('datos_no_validos');
    expect((await crear([linea(99)])).body.codigo).toBe('plato_no_existe');
    expect((await crear([linea(1)], { mesa: 16 })).body.codigo).toBe('mesa_no_existe');
    expect((await crear([])).status).toBe(400);
    // Etapa 8: el QR de mesa ya no es público (lleva el token): está en /api/dueno/mesas/:n/qr.
    expect((await request(app).get('/api/mesas/4/qr')).body.codigo).toBe('ruta_no_encontrada');
  });
});
