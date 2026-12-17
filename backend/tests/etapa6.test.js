// Etapa 6 (plan 13): agotado, barra, menú del día, marca, zonas, sala, llamadas, pedido de la mesa y «Ahora mismo».
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, CLAVE, CLAVE_TPV, crear, linea, confirmar, cocina, pasarA, enviar, entrarDemo, otraIp, cookieDe, sesionDe } = await import('./ayuda.js');
const { db } = await import('../src/db.js');

let cookie;
const dueno = (metodo, ruta, c = cookie) => request(app)[metodo](ruta).set('Cookie', c);
// Plan 17.4: la barra se lleva desde el TPV, con su código.
const barra = () => request(app).get('/api/barra/pedidos').set('X-Clave', CLAVE_TPV);
const pasarBarra = (codigo, estado) => request(app).patch(`/api/barra/pedidos/${codigo}`).set('X-Clave', CLAVE_TPV).send({ estado });
const vistoBarra = (codigo) => request(app).post(`/api/barra/pedidos/${codigo}/aviso-visto`).set('X-Clave', CLAVE_TPV);
const leerPedido = async (codigo) => (await request(app).get(`/api/pedidos/${codigo}`)).body;
const sala = async () => (await dueno('get', '/api/dueno/sala')).body;
const mesaDeSala = async (n) => (await sala()).zonas.flatMap((z) => z.mesas).find((m) => m.mesa === n);
const llamar = (mesa, tipo, base = '/api') =>
  request(app).post(`${base}/mesas/${mesa}/llamadas`).set('X-Sesion', sesionDe(mesa)).send({ tipo });
const pedidoMesa = (mesa, base = '/api') => request(app).get(`${base}/mesas/${mesa}/pedido`).set('X-Sesion', sesionDe(mesa));
const MENU_SEED = { activo: true, precio_centimos: 1350, descripcion: 'Pan, bebida y postre o café', primeros: [2, 3], segundos: [7, 8, 12], postres: [13, 16] };
const menu = (primero, segundo, postre = null) => ({
  primero: { plato_id: primero }, segundo: typeof segundo === 'object' ? segundo : { plato_id: segundo }, postre: postre && { plato_id: postre },
});

// Los restaurantes registrados sobreviven a sembrar(): cada uno con un email distinto.
let registros = 0;
async function registrar(email = `nuevo${++registros}@ejemplo.test`) {
  const res = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
    .send({ email, password: 'contrasena-segura', restaurante: 'Casa Nueva', mesas: 6 });
  return { cookie: cookieDe(res), rid: res.body.restaurante.id };
}

beforeEach(async () => {
  sembrar();
  cookie = await entrarDemo();
});

describe('seed de la etapa 6', () => {
  it('marca, zonas, Bebidas a barra, tarta agotada, menú activo, barra del seed y la mesa 9 pidiendo la cuenta', async () => {
    const carta = (await request(app).get('/api/carta')).body;
    expect(carta.marca).toEqual({ color: 'granate', lema: 'Cocina de mercado y tapas', logo: null });
    expect(carta.menu_dia).toEqual({ precio_centimos: 1350, descripcion: 'Pan, bebida y postre o café', primeros: [2, 3], segundos: [7, 8, 12], postres: [13, 16] });
    expect(carta.categorias.find((c) => c.nombre === 'Bebidas').destino).toBe('barra');
    expect(carta.categorias.filter((c) => c.destino === 'cocina')).toHaveLength(3);
    expect(carta.platos.filter((p) => p.agotado).map((p) => p.nombre)).toEqual(['Tarta del día']);
    const cuenta = (await dueno('get', '/api/cuenta')).body;
    expect(cuenta.restaurante.zonas).toEqual([
      { nombre: 'Comedor', desde: 1, hasta: 8 }, { nombre: 'Terraza', desde: 9, hasta: 13 }, { nombre: 'Barra', desde: 14, hasta: 15 },
    ]);
    // Toda ronda con bebidas tiene estado de barra: servida, salvo la de cañas de la mesa 2, que está lista.
    const barraDe = db.prepare(
      `SELECT pe.estado, pe.estado_barra, COUNT(*) AS n FROM pedidos pe
       WHERE pe.restaurante_id = 'lacomanda' AND EXISTS (SELECT 1 FROM lineas l WHERE l.pedido_numero = pe.numero AND l.plato_id IN (18, 19, 20))
       GROUP BY 1, 2 ORDER BY 1`,
    ).all().map((f) => [f.estado, f.estado_barra, f.n > 0]);
    expect(barraDe).toEqual([['listo', 'listo', true], ['servido', 'servido', true]]);
    expect((await mesaDeSala(9)).llamadas).toEqual([{ id: expect.any(Number), tipo: 'cuenta', creada_en: expect.any(String) }]);
  });
});

describe('F29: agotado', () => {
  it('el dueño lo marca, la carta lo enseña y el servidor rechaza pedirlo con 409', async () => {
    const res = await dueno('put', '/api/dueno/platos/1/agotado').send({ agotado: true });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, agotado: true, coste_centimos: 240 });
    expect((await request(app).get('/api/carta')).body.platos.find((p) => p.id === 1).agotado).toBe(true);
    const pedido = await crear([linea(10), linea(1)]);
    expect(pedido.status).toBe(409);
    expect(pedido.body.codigo).toBe('plato_agotado');

    await dueno('put', '/api/dueno/platos/1/agotado').send({ agotado: false });
    expect((await crear([linea(1)])).status).toBe(201);
  });

  it('valida el cuerpo, la sesión y que el plato sea suyo', async () => {
    expect((await dueno('put', '/api/dueno/platos/1/agotado').send({ agotado: 'sí' })).status).toBe(400);
    expect((await request(app).put('/api/dueno/platos/1/agotado').send({ agotado: true })).status).toBe(401);
    const otro = await registrar();
    expect((await dueno('put', '/api/dueno/platos/1/agotado', otro.cookie).send({ agotado: true })).body.codigo).toBe('plato_no_existe');
    const oculto = db.prepare("SELECT id FROM platos WHERE restaurante_id = 'lacomanda' AND oculto = 1").get().id;
    expect((await dueno('put', `/api/dueno/platos/${oculto}/agotado`).send({ agotado: true })).body.codigo).toBe('plato_no_existe');
  });
});

describe('F32: barra y cocina separadas', () => {
  it('categorías con destino: se crean, se cambian y se valida', async () => {
    const nueva = await dueno('post', '/api/dueno/categorias').send({ nombre: 'Cócteles', destino: 'barra' });
    expect(nueva.status).toBe(201);
    expect(nueva.body).toMatchObject({ nombre: 'Cócteles', destino: 'barra' });
    expect((await dueno('post', '/api/dueno/categorias').send({ nombre: 'Arroces' })).body.destino).toBe('cocina');
    expect((await dueno('post', '/api/dueno/categorias').send({ nombre: 'Otra', destino: 'terraza' })).status).toBe(400);
    // Renombrar sin destino lo conserva; con destino lo cambia.
    expect((await dueno('put', `/api/dueno/categorias/${nueva.body.id}`).send({ nombre: 'Combinados' })).body.destino).toBe('barra');
    expect((await dueno('put', `/api/dueno/categorias/${nueva.body.id}`).send({ nombre: 'Combinados', destino: 'cocina' })).body.destino)
      .toBe('cocina');
    expect((await dueno('get', '/api/dueno/carta')).body.categorias.every((c) => ['cocina', 'barra'].includes(c.destino))).toBe(true);
  });

  it('la ronda de solo cañas del seed está en barra y no en cocina', async () => {
    const enCocina = (await cocina()).body.pedidos;
    expect(enCocina.some((p) => p.mesa === 2)).toBe(false);
    const enBarra = (await barra()).body.pedidos;
    expect(enBarra).toHaveLength(1);
    expect(enBarra[0]).toMatchObject({ mesa: 2, estado: 'listo', estado_barra: 'listo' });
    expect(enBarra[0].lineas.map((l) => [l.plato_id, l.destino])).toEqual([[19, 'barra']]);
  });

  it('ronda mixta: cocina solo ve sus líneas con otras_lineas; la barra va aparte y no toca el estado', async () => {
    const codigo = await enviar([linea(7), linea(19), linea(20)]);
    expect((await leerPedido(codigo)).estado_barra).toBe('recibido');

    const comanda = (await cocina()).body.pedidos.find((p) => p.codigo === codigo);
    expect(comanda.lineas.map((l) => l.plato_id)).toEqual([7]);
    expect(comanda.otras_lineas).toBe(2);
    const enBarra = (await barra()).body.pedidos.find((p) => p.codigo === codigo);
    expect(enBarra.lineas.map((l) => l.plato_id)).toEqual([19, 20]);

    expect((await pasarBarra(codigo, 'servido')).body.codigo).toBe('transicion_no_valida');
    const listo = await pasarBarra(codigo, 'listo');
    expect(listo.status).toBe(200);
    expect(listo.body).toMatchObject({ estado: 'recibido', estado_barra: 'listo' });
    expect(listo.body.lineas.map((l) => l.plato_id)).toEqual([19, 20]);
    expect((await pasarBarra(codigo, 'listo')).status).toBe(200); // repetir
    expect((await pasarBarra(codigo, 'servido')).body).toMatchObject({ estado: 'recibido', estado_barra: 'servido' });
    expect((await barra()).body.pedidos.some((p) => p.codigo === codigo)).toBe(false);
    expect((await pasarBarra(codigo, 'listo')).body.codigo).toBe('transicion_no_valida');
    expect((await pasarBarra(codigo, 'preparando')).status).toBe(400);
  });

  it('ronda solo de bebidas: no existe para cocina y la barra mueve también el estado', async () => {
    const codigo = await enviar([linea(19), linea(18)]);
    expect((await cocina()).body.pedidos.some((p) => p.codigo === codigo)).toBe(false);
    expect((await pasarA(codigo, 'preparando')).body.codigo).toBe('pedido_no_existe');
    expect((await pasarBarra(codigo, 'listo')).body).toMatchObject({ estado: 'listo', estado_barra: 'listo' });
    expect((await pasarBarra(codigo, 'servido')).body).toMatchObject({ estado: 'servido', estado_barra: 'servido' });
  });

  it('ronda sin bebidas: estado_barra null y la barra da 404', async () => {
    const codigo = await enviar([linea(12)]);
    expect((await leerPedido(codigo)).estado_barra).toBeNull();
    expect((await pasarBarra(codigo, 'listo')).body.codigo).toBe('pedido_no_existe');
    expect((await vistoBarra(codigo)).body.codigo).toBe('pedido_no_existe');
  });

  it('el aviso de alergia también para la barra hasta que se ve', async () => {
    const codigo = await enviar([linea(19)], { alergenos_marcados: ['gluten'] });
    const comanda = (await barra()).body.pedidos.find((p) => p.codigo === codigo);
    expect(comanda.requiere_aviso).toBe(true);
    expect(comanda.lineas[0].avisos).toContainEqual(expect.objectContaining({ tipo: 'ingrediente', alergeno: 'gluten' }));
    expect((await pasarBarra(codigo, 'listo')).body.codigo).toBe('aviso_sin_ver');
    const visto = await vistoBarra(codigo);
    expect(visto.body.aviso_visto_en).toEqual(expect.any(String));
    expect((await pasarBarra(codigo, 'listo')).status).toBe(200);
  });

  it('«pedir otro plato» en cocina anula la ronda entera y sale de barra', async () => {
    const codigo = await enviar([linea(12), linea(19)]);
    expect((await pasarA(codigo, 'anulado')).body.estado).toBe('anulado');
    expect((await barra()).body.pedidos.some((p) => p.codigo === codigo)).toBe(false);
    expect((await pasarBarra(codigo, 'listo')).body.codigo).toBe('transicion_no_valida');
  });

  it('barra pide el código del TPV (plan 17.4: el de cocina no vale)', async () => {
    for (const res of [
      await request(app).get('/api/barra/pedidos'),
      await request(app).patch('/api/barra/pedidos/x').send({ estado: 'listo' }),
      await request(app).post('/api/barra/pedidos/x/aviso-visto'),
    ]) expect(res.body.codigo).toBe('clave_incorrecta');
    expect((await request(app).get('/api/r/lacomanda/barra/pedidos').set('X-Clave', CLAVE)).status).toBe(401);
    expect((await request(app).get('/api/r/lacomanda/barra/pedidos').set('X-Clave', CLAVE_TPV)).status).toBe(200);
  });
});

describe('F33: menú del día', () => {
  it('cada menú es la línea «Menú del día» con su precio y sus platos a 0 €; las alergias se analizan igual', async () => {
    const res = await crear([linea(19)], { menus: [menu(2, { plato_id: 7, nota: 'alérgica al marisco' }, 13)] });
    expect(res.status).toBe(201);
    const p = res.body;
    expect(p.lineas.map((l) => [l.nombre, l.precio_centimos, l.menu_dia, l.destino])).toEqual([
      ['Caña de cerveza', 300, false, 'barra'],
      ['Menú del día', 1350, true, 'ninguno'],
      ['Ensaladilla rusa', 0, true, 'cocina'],
      ['Arroz meloso de setas', 0, true, 'cocina'],
      ['Tarta de queso', 0, true, 'cocina'],
    ]);
    expect(p.total_centimos).toBe(1650);
    expect(p.requiere_aviso).toBe(true);
    expect(p.lineas[3].avisos).toContainEqual(expect.objectContaining({ alergeno: 'crustaceos', tipo: 'ingrediente' }));
    expect(p.lineas[1].avisos).toEqual([]);
    const coste = db.prepare('SELECT coste_centimos FROM lineas WHERE id = ?');
    // El coste de los platos va en la línea del menú; los platos del menú, a coste 0 (no restan margen).
    const costePlato = db.prepare('SELECT coste_centimos FROM platos WHERE id = ?');
    const suma = [2, 7, 13].reduce((s, id) => s + costePlato.get(id).coste_centimos, 0);
    expect(coste.get(p.lineas[1].id).coste_centimos).toBe(suma);
    expect(coste.get(p.lineas[3].id).coste_centimos).toBe(0);

    await confirmar(p.codigo);
    const comanda = (await cocina()).body.pedidos.find((x) => x.codigo === p.codigo);
    expect(comanda.lineas.map((l) => l.plato_id)).toEqual([2, 7, 13]);
    expect(comanda.otras_lineas).toBe(1);
    const cuenta = (await dueno('get', '/api/dueno/mesas/4/cuenta')).body;
    expect(cuenta.lineas.find((l) => l.nombre === 'Menú del día')).toMatchObject({ importe_centimos: 1350, menu_dia: true });
    expect(cuenta.total_centimos).toBe(1650);
  });

  it('sin líneas sueltas y sin postre también vale', async () => {
    const res = await crear([], { menus: [menu(3, 8)] });
    expect(res.status).toBe(201);
    expect(res.body.lineas).toHaveLength(3);
  });

  it('errores: plato fuera de su lista, sin segundo, más de 20 líneas, más de 5 menús y plato agotado', async () => {
    expect((await crear([], { menus: [menu(1, 7)] })).body.codigo).toBe('datos_no_validos'); // croquetas no es primero
    expect((await crear([], { menus: [menu(2, 7, 15)] })).body.codigo).toBe('datos_no_validos'); // brownie no es postre
    expect((await crear([], { menus: [{ primero: { plato_id: 2 } }] })).status).toBe(400);
    expect((await crear([linea(19)], { menus: Array(5).fill(menu(2, 7, 13)) })).status).toBe(400); // 1 + 5 × 4 = 21
    expect((await crear([], { menus: Array(5).fill(menu(2, 7, 13)) })).status).toBe(201); // 20 justas
    expect((await crear([], { menus: Array(6).fill(menu(2, 7)) })).status).toBe(400);
    await dueno('put', '/api/dueno/platos/13/agotado').send({ agotado: true });
    expect((await crear([], { menus: [menu(2, 7, 13)] })).body.codigo).toBe('plato_agotado');
  });

  it('sin menú activo da 409 menu_no_disponible y la carta no lo enseña', async () => {
    await dueno('put', '/api/dueno/menu-dia').send({ ...MENU_SEED, activo: false });
    expect((await request(app).get('/api/carta')).body.menu_dia).toBeNull();
    const res = await crear([], { menus: [menu(2, 7)] });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('menu_no_disponible');
  });

  it('el plato oculto no sale en ninguna carta ni se puede pedir suelto', async () => {
    const oculto = db.prepare("SELECT id FROM platos WHERE restaurante_id = 'lacomanda' AND oculto = 1").get().id;
    for (const ruta of ['/api/carta', '/api/r/lacomanda/carta']) {
      expect((await request(app).get(ruta)).body.platos.some((p) => p.id === oculto)).toBe(false);
    }
    expect((await dueno('get', '/api/dueno/carta')).body.platos.some((p) => p.id === oculto)).toBe(false);
    expect((await crear([linea(oculto)])).body.codigo).toBe('plato_no_existe');
  });

  it('GET y PUT del dueño: valida y el precio nuevo se usa en el pedido', async () => {
    expect((await dueno('get', '/api/dueno/menu-dia')).body).toEqual(MENU_SEED);
    const malos = [
      { precio_centimos: 99 }, { precio_centimos: 10_001 }, { descripcion: 'x'.repeat(121) }, { primeros: [999] },
      { segundos: [] }, { postres: [13, 13] }, { activo: 'sí' },
    ];
    for (const malo of malos) expect((await dueno('put', '/api/dueno/menu-dia').send({ ...MENU_SEED, ...malo })).status).toBe(400);
    expect((await dueno('put', '/api/dueno/menu-dia').send({ ...MENU_SEED, activo: false, segundos: [] })).status).toBe(200);

    const nuevo = { ...MENU_SEED, precio_centimos: 1500, descripcion: 'Con café', postres: [] };
    expect((await dueno('put', '/api/dueno/menu-dia').send(nuevo)).body).toEqual(nuevo);
    expect((await request(app).get('/api/carta')).body.menu_dia).toMatchObject({ precio_centimos: 1500, postres: [] });
    expect((await crear([], { menus: [menu(2, 7)] })).body.total_centimos).toBe(1500);
    expect((await dueno('get', '/api/dueno/carta')).body.platos).toHaveLength(20);
  });

  it('un restaurante nuevo no tiene menú; al guardarlo nace su plato oculto en la primera categoría', async () => {
    const otro = await registrar();
    expect((await dueno('get', '/api/dueno/menu-dia', otro.cookie)).body)
      .toEqual({ activo: false, precio_centimos: 1350, descripcion: '', primeros: [], segundos: [], postres: [] });
    expect((await request(app).get(`/api/r/${otro.rid}/carta`)).body.menu_dia).toBeNull();
    // Los platos de otro restaurante no valen.
    expect((await dueno('put', '/api/dueno/menu-dia', otro.cookie).send(MENU_SEED)).status).toBe(400);
    expect((await dueno('put', '/api/dueno/menu-dia', otro.cookie).send({ ...MENU_SEED, activo: false, primeros: [], segundos: [], postres: [] })).status)
      .toBe(200);
    const ocultos = db.prepare('SELECT categoria_id, ficha_revisada, coste_centimos FROM platos WHERE restaurante_id = ? AND oculto = 1').all(otro.rid);
    expect(ocultos).toHaveLength(1);
    expect(ocultos[0]).toMatchObject({ ficha_revisada: 1, coste_centimos: null });
  });
});

describe('F30 y F31: marca y zonas', () => {
  it('PUT /api/dueno/restaurante guarda color y lema; sin ellos los conserva', async () => {
    const res = await dueno('put', '/api/dueno/restaurante').send({ nombre: 'La Comanda', mesas: 15, color: 'verde', lema: '  Tapas y vermut  ' });
    expect(res.body.restaurante).toMatchObject({ color: 'verde', lema: 'Tapas y vermut' });
    expect((await request(app).get('/api/carta')).body.marca).toEqual({ color: 'verde', lema: 'Tapas y vermut', logo: null });
    expect((await dueno('put', '/api/dueno/restaurante').send({ nombre: 'La Comanda', mesas: 15 })).body.restaurante)
      .toMatchObject({ color: 'verde', lema: 'Tapas y vermut' });
    expect((await dueno('put', '/api/dueno/restaurante').send({ nombre: 'La Comanda', mesas: 15, color: 'rosa' })).status).toBe(400);
    expect((await dueno('put', '/api/dueno/restaurante').send({ nombre: 'La Comanda', mesas: 15, lema: 'x'.repeat(81) })).status).toBe(400);
  });

  it('PUT /api/dueno/zonas guarda y valida', async () => {
    const zonas = [{ nombre: 'Terraza', desde: 10, hasta: 15 }, { nombre: 'Salón', desde: 1, hasta: 9 }];
    const res = await dueno('put', '/api/dueno/zonas').send({ zonas });
    expect(res.status).toBe(200);
    expect(res.body.restaurante.zonas).toEqual(zonas);
    const malas = [
      [], Array.from({ length: 11 }, (_, i) => ({ nombre: `Z${i}`, desde: i + 1, hasta: i + 1 })),
      [{ nombre: '', desde: 1, hasta: 2 }], [{ nombre: 'x'.repeat(31), desde: 1, hasta: 2 }],
      [{ nombre: 'A', desde: 0, hasta: 2 }], [{ nombre: 'A', desde: 3, hasta: 2 }], [{ nombre: 'A', desde: 1, hasta: 16 }],
      [{ nombre: 'A', desde: 1, hasta: 5 }, { nombre: 'B', desde: 5, hasta: 8 }],
    ];
    for (const z of malas) {
      const mal = await dueno('put', '/api/dueno/zonas').send({ zonas: z });
      expect(mal.status).toBe(400);
      expect(mal.body.codigo).toBe('datos_no_validos');
    }
    expect((await request(app).put('/api/dueno/zonas').send({ zonas })).status).toBe(401);
  });
});

describe('F31: plano de sala', () => {
  it('agrupa por zonas con el estado de cada mesa del seed', async () => {
    const { zonas } = await sala();
    expect(zonas.map((z) => [z.nombre, z.mesas.map((m) => m.mesa)])).toEqual([
      ['Comedor', [1, 2, 3, 4, 5, 6, 7, 8]], ['Terraza', [9, 10, 11, 12, 13]], ['Barra', [14, 15]],
    ]);
    const mesas = new Map(zonas.flatMap((z) => z.mesas).map((m) => [m.mesa, m]));
    expect(mesas.get(1)).toEqual({ mesa: 1, estado: 'libre', total_centimos: 0, rondas: 0, desde: null, espera_minutos: null, llamadas: [], sesion: null });
    expect(mesas.get(2)).toMatchObject({ estado: 'para_servir', rondas: 1, total_centimos: 600, espera_minutos: null });
    expect(mesas.get(7).estado).toBe('esperando');
    expect(mesas.get(7).espera_minutos).toBeGreaterThanOrEqual(12);
    expect(mesas.get(7).desde).toEqual(expect.any(String));
    expect(mesas.get(9)).toMatchObject({ estado: 'comiendo', llamadas: [expect.objectContaining({ tipo: 'cuenta' })] });
    expect(mesas.get(11).estado).toBe('esperando');
  });

  it('una mesa sigue el ciclo esperando → para servir → comiendo → libre al cobrar', async () => {
    const codigo = await enviar([linea(12), linea(19)]);
    expect(await mesaDeSala(4)).toMatchObject({ estado: 'esperando', rondas: 1, espera_minutos: 0 });
    await pasarA(codigo, 'preparando');
    await pasarA(codigo, 'listo');
    expect((await mesaDeSala(4)).estado).toBe('esperando'); // la barra sigue en recibido
    await pasarBarra(codigo, 'listo');
    expect((await mesaDeSala(4)).estado).toBe('para_servir');
    await pasarA(codigo, 'servido');
    await pasarBarra(codigo, 'servido');
    expect(await mesaDeSala(4)).toMatchObject({ estado: 'comiendo', espera_minutos: null });
    await dueno('post', '/api/dueno/mesas/4/cobrar').send({ metodo: 'efectivo' });
    expect((await mesaDeSala(4)).estado).toBe('libre');
  });

  it('una mesa que paga por adelantado sigue «esperando» mientras cocina no termina', async () => {
    const codigo = await enviar([linea(12)]);
    await dueno('post', '/api/dueno/mesas/4/cobrar').send({ metodo: 'tarjeta' });
    expect(await mesaDeSala(4)).toMatchObject({ estado: 'esperando', total_centimos: 0, rondas: 0, espera_minutos: 0 });
    await pasarA(codigo, 'preparando');
    await pasarA(codigo, 'listo');
    expect((await mesaDeSala(4)).estado).toBe('para_servir');
    await pasarA(codigo, 'servido');
    expect((await mesaDeSala(4)).estado).toBe('libre');
  });

  it('las mesas fuera de toda zona van a «Otras»; sin zonas guardadas hay una «Sala»', async () => {
    await dueno('put', '/api/dueno/zonas').send({ zonas: [{ nombre: 'Comedor', desde: 1, hasta: 5 }] });
    expect((await sala()).zonas.map((z) => [z.nombre, z.mesas.length])).toEqual([['Comedor', 5], ['Otras', 10]]);
    const otro = await registrar();
    expect((await dueno('get', '/api/dueno/sala', otro.cookie)).body.zonas.map((z) => [z.nombre, z.mesas.length])).toEqual([['Sala', 6]]);
    expect((await request(app).get('/api/dueno/sala')).status).toBe(401);
  });
});

describe('F34: llamadas y pedido de la mesa', () => {
  it('llamar crea una llamada; repetir devuelve la misma; valida tipo y mesa', async () => {
    const primera = await llamar(3, 'camarero');
    expect(primera.status).toBe(201);
    expect(primera.body).toEqual({ id: expect.any(Number), tipo: 'camarero', creada_en: expect.any(String) });
    const otra = await llamar(3, 'camarero', '/api/r/lacomanda');
    expect(otra.status).toBe(200);
    expect(otra.body).toEqual(primera.body);
    expect((await llamar(3, 'cuenta')).status).toBe(201);
    expect((await llamar(3, 'postre')).status).toBe(400);
    expect((await llamar(99, 'camarero')).body.codigo).toBe('mesa_no_existe');
    expect((await mesaDeSala(3)).llamadas.map((l) => l.tipo)).toEqual(['camarero', 'cuenta']);
  });

  it('atender la quita de la sala; repetir da 200; otra o de otro restaurante da 404', async () => {
    const { id } = (await llamar(5, 'camarero')).body;
    expect((await dueno('patch', `/api/dueno/llamadas/${id}/atender`)).body).toEqual({ ok: true });
    expect((await dueno('patch', `/api/dueno/llamadas/${id}/atender`)).status).toBe(200);
    expect((await mesaDeSala(5)).llamadas).toEqual([]);
    expect((await llamar(5, 'camarero')).status).toBe(201); // ya atendida: una nueva
    expect((await dueno('patch', '/api/dueno/llamadas/99999/atender')).body.codigo).toBe('llamada_no_existe');
    const otro = await registrar();
    expect((await dueno('patch', `/api/dueno/llamadas/${id}/atender`, otro.cookie)).body.codigo).toBe('llamada_no_existe');
  });

  it('cobrar atiende las llamadas de «cuenta» de esa mesa, no las del camarero', async () => {
    await llamar(9, 'camarero');
    await dueno('post', '/api/dueno/mesas/9/cobrar').send({ metodo: 'tarjeta' });
    expect((await mesaDeSala(9)).llamadas.map((l) => l.tipo)).toEqual(['camarero']);
  });

  it('el pedido de la mesa junta las rondas de hoy sin notas ni alergias', async () => {
    await enviar([linea(7, 'es alérgica al marisco')]);
    await enviar([linea(7), linea(19)], { menus: [menu(2, 8)] });
    await llamar(4, 'camarero');
    const res = await pedidoMesa(4, '/api/r/lacomanda');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      mesa: 4,
      rondas: 2,
      lineas: [
        { nombre: 'Arroz meloso de setas', cantidad: 2, importe_centimos: 3000, menu_dia: false },
        { nombre: 'Caña de cerveza', cantidad: 1, importe_centimos: 300, menu_dia: false },
        { nombre: 'Menú del día', cantidad: 1, importe_centimos: 1350, menu_dia: true },
        { nombre: 'Ensaladilla rusa', cantidad: 1, importe_centimos: 0, menu_dia: true },
        { nombre: 'Merluza a la plancha', cantidad: 1, importe_centimos: 0, menu_dia: true },
      ],
      total_centimos: 4650,
      llamadas: [{ tipo: 'camarero', creada_en: expect.any(String) }],
    });
    expect(res.text).not.toMatch(/marisco|alergen|nota/);
    expect((await pedidoMesa(99)).body.codigo).toBe('mesa_no_existe');
    expect((await pedidoMesa(1)).body).toMatchObject({ rondas: 0, lineas: [], total_centimos: 0 });
  });
});

describe('F36: panel «Ahora mismo»', () => {
  it('cuenta las llamadas sin atender y la ronda más retrasada', async () => {
    const hoy = async () => (await dueno('get', '/api/panel')).body.hoy;
    const { ahora } = await hoy();
    expect(ahora.llamadas_pendientes).toBe(1);
    expect(ahora.retrasada).toMatchObject({ mesa: 7, estado: 'preparando' });
    expect(ahora.retrasada.minutos).toBeGreaterThanOrEqual(12);
    await llamar(3, 'camarero');
    expect((await hoy()).ahora.llamadas_pendientes).toBe(2);

    const otro = await registrar();
    expect((await dueno('get', '/api/panel', otro.cookie)).body.hoy.ahora).toEqual({ llamadas_pendientes: 0, retrasada: null });
  });
});
