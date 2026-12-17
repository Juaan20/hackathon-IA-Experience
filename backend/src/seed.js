// Sección 5: platos, 56 días de histórico y 11 pedidos de hoy. Sin números aleatorios en las ventas.
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { CATEGORIAS_INICIALES, PUESTOS_PRUEBA, contrasenaDemo, hashear } from './cuenta.js';
import { db, DEMO, enTransaccion, leerPlatos, MESAS } from './db.js';
import { decidir } from './decidir.js';
import { asegurarPlatoMenu } from './menuDia.js';
import { analizarNota } from './notas.js';

// Categorías de la demo con id fijo (plan 7.3: Principales es la 2). Un registro nuevo crea las mismas, sin id fijo.
const [E, P, D, B] = [1, 2, 3, 4];
export const EMAIL_DEMO = 'tecnara.grupo04@gmail.com';
const ing = (nombre, ...alergenos) => ({ nombre, alergenos });

// [id, nombre, categoría, precio, coste, base, formas cortas, descripción, ingredientes, trazas]
const PLATOS = [
  [1, 'Croquetas de jamón', E, 950, 240, 12, ['croquetas'], 'Croquetas cremosas de jamón ibérico.',
    [ing('leche entera', 'leche'), ing('harina de trigo', 'gluten'), ing('huevo', 'huevos'), ing('pan rallado', 'gluten'), ing('jamón ibérico'), ing('cebolla')],
    ['crustaceos', 'moluscos', 'pescado']],
  [2, 'Ensaladilla rusa', E, 800, 210, 8, [], 'Ensaladilla de la casa con atún.',
    [ing('patata'), ing('zanahoria'), ing('atún', 'pescado'), ing('mayonesa', 'huevos', 'mostaza'), ing('guisantes')], []],
  [3, 'Hummus con crudités', E, 750, 160, 5, ['hummus'], 'Hummus con verduras crujientes.',
    [ing('garbanzo'), ing('tahini', 'sesamo'), ing('apio', 'apio'), ing('zanahoria'), ing('limón')], ['gluten']],
  [4, 'Calamares a la andaluza', E, 1200, 430, 7, [], 'Calamares fritos con limón.',
    [ing('calamar', 'moluscos'), ing('harina de trigo', 'gluten'), ing('limón')], ['crustaceos', 'pescado']],
  [5, 'Gambas al ajillo', E, 1450, 620, 6, [], 'Gambas salteadas con ajo y guindilla.',
    [ing('gamba', 'crustaceos'), ing('ajo'), ing('guindilla'), ing('vino blanco', 'sulfitos')], []],
  [6, 'Ensalada de tomate y burrata', E, 1100, 410, 5, [], 'Tomate, burrata y pesto de anacardos.',
    [ing('tomate'), ing('burrata', 'leche'), ing('pesto de anacardos', 'frutos_cascara', 'leche')], []],
  [7, 'Arroz meloso de setas', P, 1500, 420, 7, ['arroz meloso', 'arroz de setas', 'arroz'], 'Arroz cremoso con setas de temporada y parmesano.',
    [ing('arroz'), ing('setas de temporada'), ing('fumet de gamba', 'crustaceos'), ing('cebolla'), ing('parmesano', 'leche'), ing('vino blanco', 'sulfitos')], []],
  [8, 'Merluza a la plancha', P, 1700, 710, 6, ['merluza'], 'Merluza con verduras.',
    [ing('merluza', 'pescado'), ing('calabacín'), ing('zanahoria'), ing('limón')], ['crustaceos', 'moluscos']],
  [9, 'Entrecot con patatas', P, 2100, 980, 10, ['entrecot'], 'Entrecot de vaca con patatas y pimientos.',
    [ing('entrecot de vaca'), ing('patata'), ing('pimiento de Padrón')], ['gluten']],
  [10, 'Hamburguesa de la casa', P, 1350, 460, 10, ['hamburguesa'], 'Ternera, cheddar y cebolla caramelizada en pan brioche.',
    [ing('carne de ternera'), ing('pan brioche', 'gluten', 'huevos', 'leche'), ing('queso cheddar', 'leche'), ing('salsa de mostaza', 'mostaza'), ing('cebolla caramelizada')],
    ['sesamo']],
  [11, 'Tallarines con verduras y soja', P, 1250, 310, 5, ['tallarines'], 'Tallarines salteados con verduras.',
    [ing('tallarines de trigo', 'gluten', 'huevos'), ing('salsa de soja', 'soja', 'gluten'), ing('cacahuete tostado', 'cacahuetes'), ing('sésamo', 'sesamo'), ing('pimiento')], []],
  [12, 'Pollo asado con limón', P, 1200, 360, 7, ['pollo asado', 'pollo'], 'Pollo asado con patatas y romero.',
    [ing('pollo'), ing('limón'), ing('patata'), ing('ajo'), ing('romero')], []],
  [13, 'Tarta de queso', D, 650, 170, 9, [], 'Tarta de queso al horno.',
    [ing('queso crema', 'leche'), ing('nata', 'leche'), ing('huevo', 'huevos'), ing('galleta', 'gluten')], ['frutos_cascara']],
  [14, 'Tarta del día', D, 600, 190, 4, [], 'Pregunta al personal por la de hoy.', [], []],
  [15, 'Brownie con nueces', D, 650, 180, 5, ['brownie'], 'Brownie de chocolate con nueces.',
    [ing('chocolate', 'leche', 'soja'), ing('nueces', 'frutos_cascara'), ing('huevo', 'huevos'), ing('mantequilla', 'leche'), ing('harina de trigo', 'gluten')], []],
  [16, 'Fruta de temporada', D, 450, 120, 4, [], 'Fruta fresca cortada.', [ing('fruta de temporada')], []],
  [17, 'Aperitivo de altramuces', E, 350, 80, 3, [], 'Altramuces con sal.', [ing('altramuces', 'altramuces'), ing('sal')], []],
  [18, 'Agua mineral', B, 250, 40, 25, [], 'Botella de agua mineral.', [ing('agua mineral')], []],
  [19, 'Caña de cerveza', B, 300, 70, 30, [], 'Cerveza de barril.', [ing('malta de cebada', 'gluten'), ing('lúpulo')], []],
  [20, 'Copa de vino tinto', B, 400, 130, 12, [], 'Vino tinto por copas.', [ing('vino tinto', 'sulfitos')], []],
];
const SIN_REVISAR = 14;

// Los platos del seed tienen dibujo propio; los del editor, la imagen genérica (decisión 17).
const CON_DIBUJO = new Set(PLATOS.map(([id]) => id));
// Etapa 7 (plan 14): con foto subida, su URL versionada (cambia al subir otra, así no se queda la vieja en caché).
export const imagenDe = (plato) => {
  if (plato.foto_version) return `/api/r/${plato.restaurante_id}/platos/${plato.id}/foto?v=${plato.foto_version}`;
  return plato.restaurante_id === DEMO && CON_DIBUJO.has(plato.id) ? `/platos/${plato.id}.svg` : '/platos/generico.svg';
};

const FACTOR_DIA = [1.2, 0.7, 0.8, 0.9, 1, 1.3, 1.5]; // de domingo a sábado
const VARIACION = [0.9, 1, 1.1];
const fechaMadrid = (f) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(f);

// La cuenta de prueba es la dueña del restaurante demo: si la base es antigua, cambia su email y su contraseña.
function guardarCuentaDePrueba(ahora) {
  db.prepare(
    `INSERT INTO duenos (email, password_hash, restaurante_id, creado_en) VALUES (?, ?, ?, ?)
     ON CONFLICT (restaurante_id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash`,
  ).run(EMAIL_DEMO, hashear(contrasenaDemo()), DEMO, ahora.toISOString());
}

// El restaurante se crea una vez: reiniciar no toca su nombre ni los códigos de sus puestos (los gestiona el dueño).
// Etapa 9: clave_cocina_hash ya no se usa; los códigos van en la tabla puestos.
function sembrarRestaurante(ahora) {
  db.prepare(
    `INSERT INTO restaurantes (id, nombre, mesas, clave_cocina_hash, creado_en, auto_abrir) VALUES (?, 'La Comanda', ?, NULL, ?, 1)
     ON CONFLICT (id) DO NOTHING`,
  ).run(DEMO, MESAS, ahora.toISOString());
  guardarCuentaDePrueba(ahora);
  completarPuestosDemo(ahora);
  const categoria = db.prepare('INSERT INTO categorias (id, restaurante_id, nombre, orden) VALUES (?, ?, ?, ?)');
  CATEGORIAS_INICIALES.forEach((nombre, i) => categoria.run(i + 1, DEMO, nombre, i + 1));
}

function sembrarPlatos() {
  const plato = db.prepare(
    `INSERT INTO platos (id, restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas, ficha_revisada)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const ingrediente = db.prepare('INSERT INTO ingredientes (plato_id, nombre, alergenos) VALUES (?, ?, ?)');
  for (const [id, nombre, categoria, precio, coste, , cortas, descripcion, ingredientes, trazas] of PLATOS) {
    const alias = [nombre.toLowerCase(), ...cortas];
    plato.run(id, DEMO, categoria, nombre, JSON.stringify(alias), descripcion, precio, coste, JSON.stringify(trazas), Number(id !== SIN_REVISAR));
    for (const i of ingredientes) ingrediente.run(id, i.nombre, JSON.stringify(i.alergenos));
  }
}

function crearInsertor() {
  const platos = new Map(leerPlatos().map((p) => [p.id, p]));
  const pedido = db.prepare(
    `INSERT INTO pedidos (restaurante_id, codigo, mesa, estado, alergenos_marcados, requiere_aviso, modo, creado_en, enviado_en, fecha)
     VALUES ('${DEMO}', ?, ?, ?, '[]', ?, 'diccionario', ?, ?, ?)`,
  );
  const linea = db.prepare(
    'INSERT INTO lineas (pedido_numero, plato_id, cantidad, precio_centimos, coste_centimos, nota, analisis) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  return ({ mesa, estado, enviado, fecha, lineas }) => {
    const analisis = lineas.map(([id, , nota = '']) => ({ ...analizarNota(nota), plato: platos.get(id) }));
    const decision = decidir([], analisis);
    const { lastInsertRowid } = pedido.run(randomUUID(), mesa, estado, Number(decision.requiere_aviso), enviado, enviado, fecha);
    lineas.forEach(([id, cantidad, nota = ''], i) => {
      const { modificaciones, detecciones, sin_entender } = analisis[i];
      linea.run(
        lastInsertRowid, id, cantidad, platos.get(id).precio_centimos, platos.get(id).coste_centimos, nota,
        JSON.stringify({ modificaciones, detecciones, sin_entender, avisos: decision.avisos[i] }),
      );
    });
  };
}

function sembrarHistorico(insertar, hoy) {
  for (let atras = 56; atras >= 1; atras--) {
    const dia = new Date(`${hoy}T00:00:00Z`);
    dia.setUTCDate(dia.getUTCDate() - atras);
    const fecha = dia.toISOString().slice(0, 10);
    const diaSemana = dia.getUTCDay();
    const semana = Math.floor(atras / 7);

    const unidades = PLATOS.flatMap(([id, , , , , base]) => {
      const factor = FACTOR_DIA[diaSemana] * (id === 7 && diaSemana === 2 ? 2 : 1);
      return Array(Math.round(base * factor * VARIACION[(semana + id) % 3])).fill(id);
    });

    const total = Math.round(30 * FACTOR_DIA[diaSemana]);
    const pedidos = Array.from({ length: total }, () => new Map());
    unidades.forEach((id, i) => {
      const p = pedidos[i % total];
      p.set(id, (p.get(id) ?? 0) + 1);
    });

    pedidos.forEach((p, i) => {
      if (!p.size) return;
      // Comida (11-13 UTC) o cena (19-21 UTC): el mismo día en Madrid.
      const hora = (i % 2 ? 19 : 11) + (i % 3);
      const enviado = `${fecha}T${String(hora).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00.000Z`;
      insertar({ mesa: (i % MESAS) + 1, estado: 'servido', enviado, fecha, lineas: [...p] });
    });
  }
}

// [mesa, estado, minutos atrás, líneas [plato_id, cantidad, nota]]
const HOY = [
  [1, 'servido', 40, [[1, 1], [19, 2]]],
  [3, 'servido', 50, [[9, 2], [20, 2]]],
  [5, 'servido', 60, [[7, 1], [18, 1]]],
  [6, 'servido', 70, [[10, 2], [19, 2]]],
  [8, 'servido', 80, [[12, 1], [13, 1]]],
  [9, 'servido', 90, [[4, 1], [8, 1]]],
  [10, 'servido', 100, [[2, 1], [11, 1]]],
  [12, 'servido', 110, [[6, 1], [15, 2]]],
  [2, 'listo', 18, [[19, 2]]],
  [7, 'preparando', 12, [[9, 1, 'poco hecho']]],
  [11, 'recibido', 4, [[10, 1]]],
];

// Borra los datos del restaurante demo y vuelve a crear su seed; los demás restaurantes no se tocan.
// "ahora" se recibe para poder probarlo.
export function sembrar(ahora = new Date()) {
  const hoy = fechaMadrid(ahora);
  enTransaccion(() => {
    const deDemo = `IN (SELECT numero FROM pedidos WHERE restaurante_id = '${DEMO}')`;
    db.exec(`DELETE FROM lineas WHERE pedido_numero ${deDemo}`);
    db.exec(`DELETE FROM ingredientes WHERE plato_id IN (SELECT id FROM platos WHERE restaurante_id = '${DEMO}')`);
    // Etapa 10: las sesiones de mesa se van con sus tokens (ON DELETE CASCADE).
    for (const tabla of ['pedidos', 'cobros', 'llamadas', 'sesiones_mesa', 'platos', 'categorias']) {
      db.exec(`DELETE FROM ${tabla} WHERE restaurante_id = '${DEMO}'`);
    }
    sembrarRestaurante(ahora);
    // Etapa 10 (plan 18): en la demo, el primer escaneo del QR abre la mesa.
    db.prepare('UPDATE restaurantes SET auto_abrir = 1 WHERE id = ?').run(DEMO);
    sembrarPlatos();
    const insertar = crearInsertor();
    sembrarHistorico(insertar, hoy);
    for (const [mesa, estado, minutos, lineas] of HOY) {
      const enviado = new Date(ahora.getTime() - minutos * 60_000).toISOString();
      insertar({ mesa, estado, enviado, fecha: hoy, lineas });
    }
    sembrarCobros(ahora, hoy);
    sembrarSesiones(ahora);
    completarEtapa6(ahora, true);
  });
}

// ---- Etapa 6 (plan 13.2) ----

const MENU_SEED = {
  activo: true, precio_centimos: 1350, descripcion: 'Pan, bebida y postre o café', primeros: [2, 3], segundos: [7, 8, 12], postres: [13, 16],
};
const ZONAS_SEED = [{ nombre: 'Comedor', desde: 1, hasta: 8 }, { nombre: 'Terraza', desde: 9, hasta: 13 }, { nombre: 'Barra', desde: 14, hasta: 15 }];

/**
 * Deja el restaurante de prueba como pide la etapa 6: marca, zonas, Bebidas a barra, «Tarta del día» agotada,
 * menú del día con su plato oculto, estado de barra de los pedidos con bebidas y la mesa 9 pidiendo la cuenta.
 * `reinicio`: viene de sembrar() (todo de nuevo). Si no, solo se hace una vez, en una base que aún no tiene menú del día,
 * y no pisa la marca ni las zonas que el dueño ya haya puesto. No abre transacción.
 */
export function completarEtapa6(ahora, reinicio) {
  const r = db.prepare('SELECT * FROM restaurantes WHERE id = ?').get(DEMO);
  if (!r || (!reinicio && r.menu_dia !== null)) return;

  if (reinicio || (r.color === 'azul' && r.lema === '')) {
    db.prepare("UPDATE restaurantes SET color = 'granate', lema = 'Cocina de mercado y tapas' WHERE id = ?").run(DEMO);
  }
  if (reinicio || r.zonas === null) {
    // Si el dueño ha bajado el número de mesas, las zonas se recortan a las que tiene.
    const zonas = ZONAS_SEED.filter((z) => z.desde <= r.mesas).map((z) => ({ ...z, hasta: Math.min(z.hasta, r.mesas) }));
    db.prepare('UPDATE restaurantes SET zonas = ? WHERE id = ?').run(JSON.stringify(zonas), DEMO);
  }
  db.prepare("UPDATE categorias SET destino = 'barra' WHERE restaurante_id = ? AND nombre = 'Bebidas'").run(DEMO);
  db.prepare("UPDATE platos SET agotado = 1 WHERE restaurante_id = ? AND nombre = 'Tarta del día' AND oculto = 0").run(DEMO);

  const visibles = new Set(db.prepare('SELECT id FROM platos WHERE restaurante_id = ? AND oculto = 0').all(DEMO).map((p) => p.id));
  const [primeros, segundos, postres] = [MENU_SEED.primeros, MENU_SEED.segundos, MENU_SEED.postres]
    .map((lista) => lista.filter((id) => visibles.has(id)));
  const menu = { ...MENU_SEED, activo: primeros.length > 0 && segundos.length > 0, primeros, segundos, postres };
  db.prepare('UPDATE restaurantes SET menu_dia = ? WHERE id = ?').run(JSON.stringify(menu), DEMO);
  asegurarPlatoMenu(DEMO, menu.precio_centimos);

  // Rondas con bebidas: la barra va a la par que el pedido (en el seed, servidas salvo la mesa 2, que está lista).
  db.prepare(
    `UPDATE pedidos SET estado_barra = CASE estado WHEN 'servido' THEN 'servido' WHEN 'listo' THEN 'listo' ELSE 'recibido' END
     WHERE restaurante_id = ? AND estado_barra IS NULL AND estado IN ('recibido', 'preparando', 'listo', 'servido')
       AND EXISTS (SELECT 1 FROM lineas l JOIN platos p ON p.id = l.plato_id JOIN categorias c ON c.id = p.categoria_id
                   WHERE l.pedido_numero = pedidos.numero AND p.oculto = 0 AND c.destino = 'barra')`,
  ).run(DEMO);

  if (r.mesas >= 9 && !db.prepare('SELECT 1 FROM llamadas WHERE restaurante_id = ? LIMIT 1').get(DEMO)) {
    db.prepare("INSERT INTO llamadas (restaurante_id, mesa, tipo, creada_en) VALUES (?, 9, 'cuenta', ?)")
      .run(DEMO, new Date(ahora.getTime() - 3 * 60_000).toISOString());
  }
}

// F25: [mesa, método, minutos atrás]. Las demás mesas de hoy quedan con la cuenta abierta para la demo.
const COBRADAS_HOY = [[1, 'efectivo', 20], [3, 'tarjeta', 30], [5, 'efectivo', 35], [6, 'tarjeta', 45]];

function sembrarCobros(ahora, hoy) {
  const total = db.prepare(
    `SELECT COALESCE(SUM(l.cantidad * l.precio_centimos), 0) AS total FROM lineas l JOIN pedidos pe ON pe.numero = l.pedido_numero
     WHERE pe.restaurante_id = '${DEMO}' AND pe.fecha = ? AND pe.mesa = ?`,
  );
  const cobro = db.prepare(
    `INSERT INTO cobros (restaurante_id, mesa, metodo, total_centimos, cobrado_en, fecha) VALUES ('${DEMO}', ?, ?, ?, ?, ?)`,
  );
  const marcar = db.prepare(`UPDATE pedidos SET cobro_id = ? WHERE restaurante_id = '${DEMO}' AND fecha = ? AND mesa = ?`);
  for (const [mesa, metodo, minutos] of COBRADAS_HOY) {
    const cobrado = new Date(ahora.getTime() - minutos * 60_000).toISOString();
    const { lastInsertRowid } = cobro.run(mesa, metodo, total.get(hoy, mesa).total, cobrado, hoy);
    marcar.run(lastInsertRowid, hoy, mesa);
  }
}

/**
 * Etapa 10 (plan 18): las mesas de hoy que aún no han pagado están abiertas, con algún móvil unido
 * (tokens que nadie conoce: para pedir desde ellas hay que escanear el QR y unirse).
 */
function sembrarSesiones(ahora) {
  const cobradas = new Set(COBRADAS_HOY.map(([mesa]) => mesa));
  const sesion = db.prepare(
    `INSERT INTO sesiones_mesa (restaurante_id, mesa, abierta_en, abierta_por, ultima_actividad) VALUES ('${DEMO}', ?, ?, 'qr', ?)`,
  );
  const token = db.prepare('INSERT INTO tokens_sesion (token_hash, sesion_id, creado_en) VALUES (?, ?, ?)');
  for (const [mesa, , minutos] of HOY) {
    if (cobradas.has(mesa)) continue;
    const abierta = new Date(ahora.getTime() - (minutos + 5) * 60_000).toISOString();
    const actividad = new Date(ahora.getTime() - minutos * 60_000).toISOString();
    const { lastInsertRowid } = sesion.run(mesa, abierta, actividad);
    for (let i = 0; i < 1 + (mesa % 3); i++) {
      token.run(createHash('sha256').update(randomUUID()).digest('hex'), lastInsertRowid, abierta);
    }
  }
}

/**
 * Etapa 9 (plan 17.2): el restaurante de prueba tiene «TPV 1» (tpv1demo), «TPV 2» (tpv2demo), «Cocina» (cocina1234)
 * y «Barra» (barra1234). Completa lo que falte sin pisar los códigos que ya haya puesto el dueño:
 * - TPV: el primero y el segundo (por orden de creación) reciben su código si no lo tienen; si faltan, se crean.
 * - Cocina: si ningún puesto de cocina tiene código, el primero recibe el de prueba; si no hay ninguno, se crea.
 * - Barra: el primero que no tiene código o aún comparte el de cocina (lo heredó en la migración) recibe el suyo.
 */
function completarPuestosDemo(ahora) {
  const puestos = db.prepare('SELECT * FROM puestos WHERE restaurante_id = ? ORDER BY id').all(DEMO);
  const crear = db.prepare('INSERT INTO puestos (restaurante_id, tipo, nombre, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?)');
  const poner = db.prepare('UPDATE puestos SET clave_hash = ? WHERE id = ?');
  const deTipo = (tipo) => puestos.filter((p) => p.tipo === tipo);

  PUESTOS_PRUEBA.filter((p) => p.tipo === 'tpv').forEach((prueba, i) => {
    const actual = deTipo('tpv')[i];
    if (!actual) crear.run(DEMO, 'tpv', prueba.nombre, hashear(prueba.clave), ahora.toISOString());
    else if (actual.clave_hash === null) poner.run(hashear(prueba.clave), actual.id);
  });

  const cocina = PUESTOS_PRUEBA.find((p) => p.tipo === 'cocina');
  const cocinas = deTipo('cocina');
  if (!cocinas.length) crear.run(DEMO, 'cocina', cocina.nombre, hashear(cocina.clave), ahora.toISOString());
  else if (cocinas.every((p) => p.clave_hash === null)) poner.run(hashear(cocina.clave), cocinas[0].id);
  // Plan 17.4: sin puesto de barra; la barra se lleva desde el TPV.
}

// Al arrancar: siembra si no hay restaurante de prueba; si ya lo hay, renueva la contraseña de la cuenta de prueba.
export function sembrarSiVacio(ahora = new Date()) {
  if (!db.prepare('SELECT 1 FROM platos WHERE restaurante_id = ? LIMIT 1').get(DEMO)) return sembrar(ahora);
  guardarCuentaDePrueba(ahora);
  // Etapa 9: el restaurante de prueba recibe los puestos y códigos que le falten. Los que puso el dueño no se tocan.
  enTransaccion(() => completarPuestosDemo(ahora));
  // Una base de antes de la etapa 6 se completa una vez, sin borrar nada.
  enTransaccion(() => completarEtapa6(ahora, false));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) sembrar();
