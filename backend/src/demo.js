// Datos de la demo: «El Somarda», bar-restaurante de ficción en Zaragoza (bocadillos, tapas y cocina aragonesa),
// con fotos reales de licencia libre (demo/FOTOS.md) y ~7 meses de actividad inventada.
// Va aparte del seed de los tests (seed.js): sembrar() no cambia. Sin Math.random: semilla fija.
//
// Uso: se carga sola al arrancar con una base sin datos (index.js) y se puede recargar con `npm run demo`.
// Solo toca el restaurante de la cuenta de prueba (`lacomanda`): conserva la cuenta del dueño, los puestos y sus
// códigos y el secreto de los QR.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { db, DEMO, enTransaccion, leerPlatos } from './db.js';
import { decidir } from './decidir.js';
import { asegurarPlatoMenu } from './menuDia.js';
import { analizarNota } from './notas.js';
import { sembrar } from './seed.js';

export const NOMBRE_DEMO = 'El Somarda';
export const DIAS_HISTORICO = 210;
const MESAS_DEMO = 20;
const ZONAS = [{ nombre: 'Comedor', desde: 1, hasta: 8 }, { nombre: 'Terraza', desde: 9, hasta: 14 }, { nombre: 'Barra', desde: 15, hasta: 20 }];
const CARPETA_FOTOS = new URL('../demo/fotos/', import.meta.url);

const ing = (nombre, ...alergenos) => ({ nombre, alergenos });

// Categorías en orden; destino de la comanda.
const CATEGORIAS = [
  ['tapas', 'Tapas y raciones', 'cocina'],
  ['bocadillos', 'Bocadillos', 'cocina'],
  ['principales', 'Platos', 'cocina'],
  ['postres', 'Postres', 'cocina'],
  ['bebidas', 'Bebidas', 'barra'],
];

// [slug, nombre, categoría, precio, coste, formas cortas, descripción, ingredientes, trazas, ficha revisada]
const PLATOS = [
  ['croquetas', 'Croquetas caseras de jamón', 'tapas', 950, 230, ['croquetas'], 'Seis croquetas cremosas de jamón serrano, fritas al momento.',
    [ing('leche entera', 'leche'), ing('mantequilla', 'leche'), ing('harina de trigo', 'gluten'), ing('huevo', 'huevos'), ing('pan rallado', 'gluten'), ing('jamón serrano'), ing('cebolla')],
    ['pescado', 'crustaceos', 'moluscos'], true],
  ['bravas', 'Patatas bravas', 'tapas', 650, 110, ['bravas'], 'Patata frita con salsa brava picante y un punto de alioli.',
    [ing('patata'), ing('salsa brava (pimentón, guindilla y aceite)'), ing('alioli', 'huevos')], ['gluten', 'pescado'], true],
  ['huevos-rotos', 'Huevos rotos con jamón', 'tapas', 1150, 330, ['huevos rotos'], 'Huevos de corral sobre patatas fritas y jamón serrano.',
    [ing('huevo', 'huevos'), ing('patata'), ing('jamón serrano'), ing('aceite de oliva')], [], true],
  ['calamares', 'Calamares a la romana', 'tapas', 1200, 420, ['calamares'], 'Anillas de calamar rebozadas con limón.',
    [ing('calamar', 'moluscos'), ing('harina de trigo', 'gluten'), ing('huevo', 'huevos'), ing('limón')], ['crustaceos', 'pescado'], true],
  ['tortilla', 'Tortilla de patata', 'tapas', 750, 150, ['tortilla'], 'Jugosa, con cebolla, en ración.',
    [ing('huevo', 'huevos'), ing('patata'), ing('cebolla'), ing('aceite de oliva')], [], true],
  ['gildas', 'Gildas', 'tapas', 450, 120, ['gilda', 'gildas'], 'Dos banderillas de anchoa, piparra y aceituna.',
    [ing('anchoa', 'pescado'), ing('piparra en vinagre', 'sulfitos'), ing('aceituna manzanilla')], [], true],
  ['longaniza', 'Longaniza de Graus a la brasa', 'tapas', 950, 300, ['longaniza'], 'Longaniza de Graus hecha a la brasa, con pan de hogaza.',
    [ing('longaniza de Graus'), ing('pan de hogaza', 'gluten')], ['soja', 'leche'], true],
  ['migas', 'Migas de pastor con uva', 'tapas', 900, 200, ['migas'], 'Migas con ajo, panceta y chorizo, con uva fresca.',
    [ing('pan del día anterior', 'gluten'), ing('ajo'), ing('panceta'), ing('chorizo'), ing('uva')], [], false],
  ['borrajas', 'Borrajas con patata', 'tapas', 850, 190, ['borrajas'], 'La verdura de la huerta aragonesa, con patata y aceite de oliva.',
    [ing('borraja'), ing('patata'), ing('ajo'), ing('aceite de oliva')], [], true],
  ['ensalada-tomate', 'Ensalada de tomate rosa', 'tapas', 900, 260, ['ensalada', 'ensalada de tomate'], 'Tomate rosa de Barbastro con cebolleta, aceitunas y ventresca.',
    [ing('tomate rosa'), ing('cebolleta'), ing('ventresca de atún', 'pescado'), ing('aceituna'), ing('vinagre de Jerez', 'sulfitos')], [], true],
  ['padron', 'Pimientos de Padrón', 'tapas', 700, 150, ['pimientos de padrón', 'padrón'], 'Fritos y con sal en escamas: unos pican y otros no.',
    [ing('pimiento de Padrón'), ing('sal en escamas'), ing('aceite de oliva')], [], true],
  ['quesos', 'Tabla de quesos aragoneses', 'tapas', 1300, 480, ['quesos', 'tabla de quesos'], 'Quesos de oveja y cabra de Aragón con membrillo y nueces.',
    [ing('queso de oveja curado', 'leche'), ing('queso de cabra', 'leche'), ing('membrillo'), ing('nueces', 'frutos_cascara'), ing('picos de pan', 'gluten', 'sesamo')], [], false],
  ['ensaladilla', 'Ensaladilla rusa', 'tapas', 750, 190, ['ensaladilla'], 'Ensaladilla de la casa con atún y aceitunas.',
    [ing('patata'), ing('zanahoria'), ing('atún', 'pescado'), ing('mayonesa', 'huevos', 'mostaza'), ing('aceituna')], [], true],

  ['paquito', 'Paquito de ternasco', 'bocadillos', 850, 290, ['paquito', 'bocadillo de ternasco'], 'Ternasco de Aragón desmigado con cebolla confitada en pan de barra crujiente.',
    [ing('ternasco de Aragón'), ing('cebolla confitada'), ing('pan de barra', 'gluten'), ing('alioli suave', 'huevos')], ['sesamo'], true],
  ['bocadillo-calamares', 'Bocadillo de calamares', 'bocadillos', 750, 240, ['bocadillo de calamares'], 'Calamares a la romana en pan crujiente, con alioli.',
    [ing('calamar', 'moluscos'), ing('harina de trigo', 'gluten'), ing('pan de barra', 'gluten'), ing('alioli', 'huevos')], ['crustaceos', 'pescado', 'sesamo'], true],
  ['lomo-queso', 'Bocadillo de lomo con queso', 'bocadillos', 750, 220, ['lomo con queso'], 'Lomo a la plancha, queso tierno y pimiento verde frito.',
    [ing('lomo de cerdo'), ing('queso tierno', 'leche'), ing('pimiento verde'), ing('pan de barra', 'gluten')], ['sesamo'], true],
  ['somarda', 'Bocata Somarda', 'bocadillos', 890, 300, ['somarda', 'bocata somarda'], 'El de la casa: lomo, bacon, queso fundido, pimiento verde y huevo frito.',
    [ing('lomo de cerdo'), ing('bacon'), ing('queso fundido', 'leche'), ing('huevo', 'huevos'), ing('pimiento verde'), ing('pan de barra', 'gluten')], ['sesamo', 'mostaza'], true],

  ['ternasco', 'Ternasco de Aragón asado', 'principales', 1950, 820, ['ternasco'], 'Paletilla de ternasco al horno con patatas panaderas.',
    [ing('paletilla de ternasco de Aragón'), ing('patata'), ing('ajo'), ing('vino blanco', 'sulfitos'), ing('romero')], [], true],
  ['entrecot', 'Entrecot a la brasa', 'principales', 2200, 1050, ['entrecot'], 'Entrecot de vaca a la brasa con patatas fritas y pimientos.',
    [ing('entrecot de vaca'), ing('patata'), ing('pimiento de Padrón')], ['gluten'], true],
  ['ajoarriero', 'Bacalao al ajoarriero', 'principales', 1650, 620, ['bacalao', 'ajoarriero'], 'Bacalao desmigado con patata, pimiento, tomate y huevo.',
    [ing('bacalao', 'pescado'), ing('patata'), ing('pimiento'), ing('tomate'), ing('huevo', 'huevos'), ing('ajo')], ['crustaceos', 'moluscos'], true],
  ['chilindron', 'Pollo al chilindrón', 'principales', 1450, 400, ['pollo', 'chilindrón'], 'Pollo de corral guisado con pimiento rojo, tomate y jamón.',
    [ing('pollo de corral'), ing('pimiento rojo'), ing('tomate'), ing('cebolla'), ing('jamón serrano'), ing('vino blanco', 'sulfitos')], [], true],
  ['carrilleras', 'Carrilleras al vino de Cariñena', 'principales', 1600, 520, ['carrilleras'], 'Carrilleras de cerdo guisadas a fuego lento con puré de patata.',
    [ing('carrillera de cerdo'), ing('vino tinto de Cariñena', 'sulfitos'), ing('zanahoria'), ing('apio', 'apio'), ing('puré de patata', 'leche')], [], true],
  ['hamburguesa', 'Hamburguesa de ternera', 'principales', 1350, 450, ['hamburguesa'], 'Ternera, cheddar y cebolla caramelizada en pan brioche.',
    [ing('carne de ternera'), ing('pan brioche', 'gluten', 'huevos', 'leche'), ing('queso cheddar', 'leche'), ing('cebolla caramelizada'), ing('salsa de mostaza', 'mostaza')], ['sesamo'], true],

  ['melocoton', 'Melocotón con vino', 'postres', 550, 150, ['melocotón con vino'], 'Melocotón en almíbar de vino tinto y canela.',
    [ing('melocotón'), ing('vino tinto', 'sulfitos'), ing('azúcar'), ing('canela')], [], true],
  ['tarta-queso', 'Tarta de queso', 'postres', 600, 170, ['tarta de queso'], 'Tarta de queso al horno, cremosa por dentro.',
    [ing('queso crema', 'leche'), ing('nata', 'leche'), ing('huevo', 'huevos'), ing('galleta', 'gluten')], ['frutos_cascara'], true],
  ['torrija', 'Torrija caramelizada', 'postres', 600, 130, ['torrija'], 'Torrija de pan brioche empapada en leche y caramelizada.',
    [ing('pan brioche', 'gluten', 'huevos', 'leche'), ing('leche', 'leche'), ing('huevo', 'huevos'), ing('azúcar'), ing('canela')], [], true],
  ['flan', 'Flan de huevo casero', 'postres', 450, 90, ['flan'], 'Flan de la casa con caramelo.',
    [ing('huevo', 'huevos'), ing('leche entera', 'leche'), ing('azúcar')], [], true],

  ['cana', 'Caña de cerveza', 'bebidas', 250, 55, ['caña', 'cerveza'], 'Cerveza de barril bien tirada.',
    [ing('malta de cebada', 'gluten'), ing('lúpulo')], [], true],
  ['vino', 'Copa de garnacha', 'bebidas', 350, 110, ['vino', 'copa de vino', 'garnacha'], 'Tinto garnacha de Campo de Borja.',
    [ing('vino tinto', 'sulfitos')], [], true],
  ['vermut', 'Vermut de grifo', 'bebidas', 300, 80, ['vermut', 'vermú'], 'Con hielo, naranja y aceituna.',
    [ing('vermut rojo', 'sulfitos'), ing('naranja'), ing('aceituna')], [], true],
  ['agua', 'Agua mineral', 'bebidas', 200, 35, ['agua'], 'Botella de 50 cl.', [ing('agua mineral')], [], true],
  ['refresco', 'Refresco', 'bebidas', 250, 70, ['refresco'], 'Cola, naranja o limón.', [ing('refresco de cola, naranja o limón')], [], true],
  ['cafe', 'Café', 'bebidas', 160, 25, ['café', 'cortado'], 'Solo, cortado o con leche.', [ing('café'), ing('leche (cortado o con leche)', 'leche')], [], true],
];

const MENU = {
  activo: true, precio_centimos: 1450, descripcion: 'Primero, segundo, pan, bebida y postre o café',
  primeros: ['ensaladilla', 'borrajas', 'migas', 'ensalada-tomate'],
  segundos: ['chilindron', 'ajoarriero', 'carrilleras', 'hamburguesa'],
  postres: ['flan', 'melocoton', 'tarta-queso'],
};
const AGOTADOS = ['torrija'];

// ---- Azar con semilla fija (mulberry32) ----
function azar(semilla) {
  let a = semilla >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (min, max) => min + Math.floor(r() * (max - min + 1));
  r.elegir = (pesos) => { // pesos: [[valor, peso], ...]
    const total = pesos.reduce((s, [, p]) => s + p, 0);
    let x = r() * total;
    for (const [valor, p] of pesos) if ((x -= p) < 0) return valor;
    return pesos[pesos.length - 1][0];
  };
  return r;
}

// ---- Fechas ----
const fechaMadrid = (f) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(f);
const sumarDias = (fecha, dias) => {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
// Diferencia de Madrid con UTC ese día, en horas (1 en invierno, 2 en verano).
const HORA_MADRID = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' });
function desfase(fecha) {
  return Number(HORA_MADRID.format(new Date(`${fecha}T12:00:00Z`))) - 12;
}
// Hora local de Madrid (minutos desde las 0:00) → ISO UTC.
const isoMadrid = (fecha, minutos) => new Date(Date.parse(`${fecha}T00:00:00Z`) + (minutos - desfase(fecha) * 60) * 60_000).toISOString();

// ---- Calendario: cuánta gente viene ----
const FACTOR_SEMANA = [1.2, 0.7, 0.85, 0.9, 1.0, 1.35, 1.6]; // domingo a sábado
const PILAR = { inicio: '2026-10-09', fin: '2026-10-18', grande: '2026-10-12' };
const FESTIVOS = new Set(['2026-08-15', '2026-10-12', '2026-11-01', '2026-12-08', '2026-12-06']);

function factorDia(fecha, dia, desdeInicio) {
  const mes = Number(fecha.slice(5, 7));
  const fiesta = FESTIVOS.has(fecha) || (fecha >= PILAR.inicio && fecha <= PILAR.fin);
  let f = fiesta ? Math.max(FACTOR_SEMANA[dia], 1.4) : FACTOR_SEMANA[dia]; // un festivo es como un fin de semana
  if (mes === 8) f *= 0.72; // Zaragoza se vacía en agosto
  if (mes === 7 || (mes === 6 && Number(fecha.slice(8)) > 15)) f *= 1.12; // terraza
  if (fecha >= PILAR.inicio && fecha <= PILAR.fin) f *= fecha === PILAR.grande ? 2.3 : 1.75;
  else if (FESTIVOS.has(fecha)) f *= 1.3;
  if (mes === 12 && dia >= 4 && dia <= 6) f *= 1.15; // cenas de empresa
  // Tendencia: el local va a más (+18 % de mayo a diciembre).
  return f * (0.9 + 0.18 * desdeInicio);
}

// Cuánto se pide cada plato según el mes (temporada) y desde cuándo está en carta.
function pesoPlato(slug, fecha) {
  const mes = Number(fecha.slice(5, 7));
  const verano = mes >= 6 && mes <= 9;
  const invierno = mes >= 11 || mes <= 3;
  switch (slug) {
    case 'ensalada-tomate': return verano ? 3 : mes === 10 ? 1 : 0.3;
    case 'borrajas': return invierno ? 2.2 : verano ? 0.4 : 1.2;
    case 'migas': return invierno ? 2 : verano ? 0.5 : 1.2;
    case 'melocoton': return mes >= 9 && mes <= 11 ? 3 : 1;
    case 'carrilleras': return invierno ? 1.8 : verano ? 0.6 : 1.2;
    case 'padron': return verano ? 2 : 0.8;
    case 'somarda': { // nuevo en septiembre, y va a más
      if (fecha < '2026-09-07') return 0;
      const semanas = (Date.parse(fecha) - Date.parse('2026-09-07')) / (7 * 86_400_000);
      return Math.min(3.2, 0.8 + semanas * 0.2);
    }
    case 'hamburguesa': return fecha < '2026-09-07' ? 1.6 : 1.1;
    case 'torrija': return 0; // agotada (y no se ha hecho en todo el periodo: se estrena en Navidad)
    default: return 1;
  }
}

// Preferencias base por grupo.
const PESOS = {
  tapas: { croquetas: 10, bravas: 11, 'huevos-rotos': 6, calamares: 6, tortilla: 7, gildas: 4, longaniza: 4, migas: 3, borrajas: 2, 'ensalada-tomate': 3, padron: 4, quesos: 2, ensaladilla: 6 },
  bocadillos: { paquito: 10, 'bocadillo-calamares': 7, 'lomo-queso': 6, somarda: 5 },
  principales: { ternasco: 7, entrecot: 6, ajoarriero: 3, chilindron: 4, carrilleras: 3, hamburguesa: 6 },
  postres: { melocoton: 4, 'tarta-queso': 7, torrija: 3, flan: 4 },
  bebidaComida: { cana: 8, vino: 6, agua: 5, refresco: 3 },
  bebidaVermut: { vermut: 8, cana: 7, vino: 3, refresco: 1 },
  bebidaCena: { cana: 10, vino: 6, agua: 3, refresco: 3 },
};

// ---- Carga ----

/** Sustituye los datos del restaurante de prueba por los de la demo. `ahora` para poder probarlo. */
export function cargarDemo(ahora = new Date()) {
  // Base vacía: el seed crea restaurante, cuenta de prueba y puestos; aquí se sustituye todo lo demás.
  if (!db.prepare('SELECT 1 FROM restaurantes WHERE id = ?').get(DEMO)) sembrar(ahora);
  const hoy = fechaMadrid(ahora);
  const r = azar(20261216);

  return enTransaccion(() => {
    borrarDatos();
    db.prepare(
      `UPDATE restaurantes SET nombre = ?, mesas = ?, color = 'teja', lema = 'Bocadillos, tapas y cocina aragonesa',
       zonas = ?, auto_abrir = 1 WHERE id = ?`,
    ).run(NOMBRE_DEMO, MESAS_DEMO, JSON.stringify(ZONAS), DEMO);

    const { porSlug, destinoBarra } = crearCarta(ahora);
    const insertar = crearInsertor(porSlug, destinoBarra);
    const tpv = db.prepare("SELECT id FROM puestos WHERE restaurante_id = ? AND tipo = 'tpv' ORDER BY id").all(DEMO).map((p) => p.id);
    const resumen = generarHistorico({ r, hoy, insertar, porSlug, tpv });
    generarHoy({ ahora, hoy, insertar, porSlug, tpv });
    return { ...resumen, platos: porSlug.size };
  });
}

function borrarDatos() {
  const deDemo = `IN (SELECT numero FROM pedidos WHERE restaurante_id = '${DEMO}')`;
  db.exec(`DELETE FROM lineas WHERE pedido_numero ${deDemo}`);
  db.exec(`DELETE FROM pedidos WHERE restaurante_id = '${DEMO}'`);
  for (const tabla of ['cobros', 'llamadas', 'sesiones_mesa']) db.exec(`DELETE FROM ${tabla} WHERE restaurante_id = '${DEMO}'`);
  const platos = `IN (SELECT id FROM platos WHERE restaurante_id = '${DEMO}')`;
  db.exec(`DELETE FROM ingredientes WHERE plato_id ${platos}`);
  db.exec(`DELETE FROM fotos_platos WHERE plato_id ${platos}`);
  db.exec(`DELETE FROM platos WHERE restaurante_id = '${DEMO}'`);
  db.exec(`DELETE FROM categorias WHERE restaurante_id = '${DEMO}'`);
}

// Dieta declarada en la demo (solo se muestra el sello en la ficha del plato; vegano implica vegetariano).
const VEGANOS = new Set(['borrajas', 'padron', 'melocoton', 'agua', 'cana', 'vino', 'vermut', 'refresco']);
const VEGETARIANOS = new Set([
  'bravas', 'tortilla', 'borrajas', 'padron', 'tarta-queso', 'torrija', 'flan', 'melocoton',
  'cafe', 'agua', 'cana', 'vino', 'vermut', 'refresco',
]);

function crearCarta(ahora) {
  const categoria = db.prepare('INSERT INTO categorias (restaurante_id, nombre, orden, destino) VALUES (?, ?, ?, ?)');
  const categorias = new Map();
  CATEGORIAS.forEach(([clave, nombre, destino], i) => {
    categorias.set(clave, Number(categoria.run(DEMO, nombre, i + 1, destino).lastInsertRowid));
  });

  // Ids a partir de 101 (y por encima de los de otros restaurantes): los platos 1-20 del seed tienen dibujo propio
  // y una id reutilizada lo heredaría.
  const otros = db.prepare('SELECT COALESCE(MAX(id), 0) AS m FROM platos').get().m;
  let id = Math.max(101, otros + 1);
  const plato = db.prepare(
    `INSERT INTO platos (id, restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas,
       ficha_revisada, agotado, foto_version, vegano, vegetariano) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const ingrediente = db.prepare('INSERT INTO ingredientes (plato_id, nombre, alergenos) VALUES (?, ?, ?)');
  const foto = db.prepare('INSERT INTO fotos_platos (plato_id, tipo, datos) VALUES (?, ?, ?)');
  const porSlug = new Map();
  for (const [slug, nombre, cat, precio, coste, cortas, descripcion, ingredientes, trazas, revisada] of PLATOS) {
    const archivo = new URL(`${slug}.jpg`, CARPETA_FOTOS);
    const datos = existsSync(archivo) ? readFileSync(archivo) : null;
    const conFoto = datos && datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff;
    const alias = [...new Set([nombre.toLowerCase(), ...cortas])];
    const vegano = VEGANOS.has(slug);
    const vegetariano = vegano || VEGETARIANOS.has(slug);
    plato.run(id, DEMO, categorias.get(cat), nombre, JSON.stringify(alias), descripcion, precio, coste, JSON.stringify(trazas),
      Number(revisada), Number(AGOTADOS.includes(slug)), conFoto ? ahora.getTime() : null, Number(vegano), Number(vegetariano));
    for (const i of ingredientes) ingrediente.run(id, i.nombre, JSON.stringify(i.alergenos));
    if (conFoto) foto.run(id, 'image/jpeg', datos);
    porSlug.set(slug, { id, slug, cat, precio, coste });
    id++;
  }

  const menu = { ...MENU, ...Object.fromEntries(['primeros', 'segundos', 'postres'].map((l) => [l, MENU[l].map((s) => porSlug.get(s).id)])) };
  db.prepare('UPDATE restaurantes SET menu_dia = ? WHERE id = ?').run(JSON.stringify(menu), DEMO);
  const oculto = asegurarPlatoMenu(DEMO, menu.precio_centimos);
  porSlug.set('menu', { id: oculto, slug: 'menu', cat: null, precio: menu.precio_centimos, coste: null });
  const destinoBarra = new Set([...porSlug.values()].filter((p) => p.cat === 'bebidas').map((p) => p.id));
  return { porSlug, destinoBarra };
}

// Inserta un pedido (ronda) con sus líneas. lineas: [{slug, cantidad, nota?, menu?: [primero, segundo, postre]}]
function crearInsertor(porSlug, destinoBarra) {
  const platos = new Map(leerPlatos(DEMO, { ocultos: true }).map((p) => [p.id, p]));
  const pedido = db.prepare(
    `INSERT INTO pedidos (restaurante_id, codigo, mesa, estado, alergenos_marcados, requiere_aviso, modo, creado_en, enviado_en, fecha,
       estado_barra, cobro_id) VALUES ('${DEMO}', ?, ?, ?, '[]', ?, 'diccionario', ?, ?, ?, ?, ?)`,
  );
  const linea = db.prepare(
    `INSERT INTO lineas (pedido_numero, plato_id, cantidad, precio_centimos, coste_centimos, nota, analisis, menu_dia)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const vacia = (() => {
    const { modificaciones, detecciones, sin_entender } = analizarNota('');
    return JSON.stringify({ modificaciones, detecciones, sin_entender, avisos: [] });
  })();

  return ({ mesa, estado, estadoBarra, enviado, fecha, lineas, cobro = null }) => {
    // Filas a guardar, como pedidos.js: el menú es la línea del plato oculto (con el coste de sus platos) y sus platos a 0 €.
    const filas = [];
    for (const l of lineas) {
      if (l.menu) {
        const elegidos = l.menu.filter(Boolean).map((s) => porSlug.get(s));
        for (let n = 0; n < l.cantidad; n++) {
          filas.push({ id: porSlug.get('menu').id, cantidad: 1, precio: porSlug.get('menu').precio, coste: elegidos.reduce((s, p) => s + p.coste, 0), nota: '', menu: 1 });
          for (const p of elegidos) filas.push({ id: p.id, cantidad: 1, precio: 0, coste: 0, nota: '', menu: 1 });
        }
      } else {
        const p = porSlug.get(l.slug);
        filas.push({ id: p.id, cantidad: l.cantidad, precio: p.precio, coste: p.coste, nota: l.nota ?? '', menu: 0 });
      }
    }
    const conNotas = filas.some((f) => f.nota);
    let analisis = null;
    let decision = { requiere_aviso: false, avisos: filas.map(() => []) };
    if (conNotas) {
      analisis = filas.map((f) => ({ ...analizarNota(f.nota), plato: platos.get(f.id) }));
      decision = decidir([], analisis);
    }
    const barra = filas.some((f) => destinoBarra.has(f.id));
    const { lastInsertRowid } = pedido.run(randomUUID(), mesa, estado, Number(decision.requiere_aviso), enviado, enviado, fecha,
      barra ? (estadoBarra ?? (estado === 'servido' ? 'servido' : estado === 'listo' ? 'listo' : 'recibido')) : null, cobro);
    filas.forEach((f, i) => {
      const json = analisis
        ? JSON.stringify({ modificaciones: analisis[i].modificaciones, detecciones: analisis[i].detecciones, sin_entender: analisis[i].sin_entender, avisos: decision.avisos[i] })
        : vacia;
      linea.run(lastInsertRowid, f.id, f.cantidad, f.precio, f.coste, f.nota, json, f.menu);
    });
    return { numero: Number(lastInsertRowid), total: filas.reduce((s, f) => s + f.precio * f.cantidad, 0) };
  };
}

// ---- Histórico ----

const MESAS_ZONA = {
  comedor: [1, 2, 3, 4, 5, 6, 7, 8],
  terraza: [9, 10, 11, 12, 13, 14],
  barra: [15, 16, 17, 18, 19, 20],
};

function generarHistorico({ r, hoy, insertar, porSlug, tpv }) {
  const cobro = db.prepare(
    `INSERT INTO cobros (restaurante_id, mesa, metodo, total_centimos, cobrado_en, fecha, puesto_id) VALUES ('${DEMO}', ?, ?, ?, ?, ?, ?)`,
  );
  const marcar = db.prepare('UPDATE pedidos SET cobro_id = ? WHERE numero = ?');
  let pedidos = 0;
  let mesasServidas = 0;
  const elegir = (grupo, fecha) => r.elegir(Object.entries(PESOS[grupo]).map(([s, p]) => [s, p * pesoPlato(s, fecha)]));
  const disponible = (s) => porSlug.has(s);

  for (let atras = DIAS_HISTORICO; atras >= 1; atras--) {
    const fecha = sumarDias(hoy, -atras);
    const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
    const mes = Number(fecha.slice(5, 7));
    const factor = factorDia(fecha, dia, 1 - atras / DIAS_HISTORICO);
    const laborable = dia >= 1 && dia <= 5 && !FESTIVOS.has(fecha) && !(fecha >= PILAR.inicio && fecha <= PILAR.fin);
    const terraza = mes >= 5 && mes <= 10 ? 1 : 0.35; // en invierno, terraza con estufas
    const ruido = () => 0.85 + r() * 0.3;

    // Servicios del día: [tipo, mesas, minuto de inicio, minuto de fin]
    const servicios = [];
    if (dia === 0 || dia === 6 || !laborable) servicios.push(['vermut', Math.round(9 * factor * ruido()), 12 * 60, 14 * 60]);
    if (laborable) servicios.push(['menu', Math.round(13 * factor * ruido()), 13 * 60 + 15, 15 * 60]);
    servicios.push(['comida', Math.round((laborable ? 5 : 12) * factor * ruido()), 13 * 60 + 30, 15 * 60 + 30]);
    const cena = [0.25, 0.25, 0.3, 0.4, 0.75, 1.15, 1.25][dia]; // las cenas, sobre todo jueves a sábado
    servicios.push(['cena', Math.round(16 * cena * factor * ruido()), 20 * 60 + 30, 23 * 60]);

    for (const [tipo, numMesas, inicio, fin] of servicios) {
      const libres = new Set();
      const zonaPesos = tipo === 'vermut'
        ? [['barra', 3], ['terraza', 3 * terraza], ['comedor', 1]]
        : tipo === 'cena' ? [['comedor', 3], ['terraza', 2 * terraza], ['barra', 1.5]]
          : [['comedor', 4], ['terraza', 2 * terraza], ['barra', 0.7]];
      for (let m = 0; m < numMesas; m++) {
        const zona = r.elegir(zonaPesos);
        const candidatas = MESAS_ZONA[zona].filter((n) => !libres.has(n));
        if (!candidatas.length) continue;
        const mesa = candidatas[r.entre(0, candidatas.length - 1)];
        libres.add(mesa);
        const pax = zona === 'barra' ? r.elegir([[1, 3], [2, 5], [3, 2]]) : r.elegir([[1, 1], [2, 6], [3, 3], [4, 4], [5, 1], [6, 1]]);
        const rondas = comanda({ tipo, pax, fecha, r, elegir, disponible });
        let minuto = inicio + r.entre(0, Math.max(0, fin - inicio - 30));
        let total = 0;
        const numeros = [];
        for (const lineas of rondas) {
          const hecho = insertar({ mesa, estado: 'servido', enviado: isoMadrid(fecha, minuto), fecha, lineas });
          numeros.push(hecho.numero);
          total += hecho.total;
          minuto += r.entre(25, 55);
          pedidos++;
        }
        mesasServidas++;
        const metodo = r() < (tipo === 'vermut' ? 0.55 : 0.74) ? 'tarjeta' : 'efectivo';
        const puesto = tpv.length > 1 && zona === 'terraza' ? tpv[1] : tpv[0] ?? null;
        const { lastInsertRowid } = cobro.run(mesa, metodo, total, isoMadrid(fecha, minuto + r.entre(10, 30)), fecha, puesto);
        for (const n of numeros) marcar.run(lastInsertRowid, n);
      }
    }
  }
  return { dias: DIAS_HISTORICO, pedidos, mesas: mesasServidas };
}

// Rondas de una mesa según el servicio. Devuelve [[{slug, cantidad} | {menu, cantidad}]]
function comanda({ tipo, pax, fecha, r, elegir, disponible }) {
  const sumar = (lista, slug, n = 1) => {
    if (!disponible(slug)) return;
    const l = lista.find((x) => x.slug === slug);
    if (l) l.cantidad += n; else lista.push({ slug, cantidad: n });
  };
  const ronda1 = [];
  const ronda2 = [];
  const bebida = tipo === 'vermut' ? 'bebidaVermut' : tipo === 'cena' ? 'bebidaCena' : 'bebidaComida';

  if (tipo === 'menu') {
    // Menú del día: bebida incluida; algunos piden además una caña o un café aparte.
    for (let i = 0; i < pax; i++) {
      const p = r.elegir([['ensaladilla', 3], ['borrajas', 2 * pesoPlato('borrajas', fecha)], ['migas', 2 * pesoPlato('migas', fecha)], ['ensalada-tomate', 2 * pesoPlato('ensalada-tomate', fecha)]]);
      const s = r.elegir([['chilindron', 4], ['ajoarriero', 2], ['carrilleras', 2.5 * pesoPlato('carrilleras', fecha)], ['hamburguesa', 3]]);
      const d = r() < 0.65 ? r.elegir([['flan', 4], ['melocoton', 2 * pesoPlato('melocoton', fecha)], ['tarta-queso', 3]]) : null;
      const igual = ronda1.find((l) => l.menu && l.menu.join() === [p, s, d].join());
      if (igual) igual.cantidad++; else ronda1.push({ menu: [p, s, d], cantidad: 1 });
    }
    if (r() < 0.3) sumar(ronda2, 'cafe', Math.max(1, Math.round(pax * 0.6)));
    return ronda2.length ? [ronda1, ronda2] : [ronda1];
  }

  for (let i = 0; i < pax; i++) sumar(ronda1, elegir(bebida, fecha));
  if (tipo === 'vermut') {
    for (let i = 0; i < Math.max(1, Math.round(pax * 0.8)); i++) sumar(ronda1, r.elegir([['gildas', 4], ['bravas', 4], ['croquetas', 2], ['tortilla', 2], ['padron', pesoPlato('padron', fecha)]]));
    if (r() < 0.5) for (let i = 0; i < pax; i++) sumar(ronda2, elegir(bebida, fecha));
    return ronda2.length ? [ronda1, ronda2] : [ronda1];
  }

  // Comida y cena a la carta: raciones para compartir y un plato o bocadillo por persona.
  const raciones = Math.max(1, Math.round(pax * (tipo === 'cena' ? 0.8 : 0.5)));
  for (let i = 0; i < raciones; i++) sumar(ronda1, elegir('tapas', fecha));
  for (let i = 0; i < pax; i++) {
    const quiere = tipo === 'cena' ? r.elegir([['bocadillos', 5], ['principales', 3], ['nada', 2]]) : r.elegir([['principales', 6], ['bocadillos', 2], ['nada', 1]]);
    if (quiere !== 'nada') sumar(ronda1, elegir(quiere, fecha));
  }
  // Segunda ronda: postres, cafés y otra bebida.
  for (let i = 0; i < pax; i++) {
    if (r() < (tipo === 'cena' ? 0.3 : 0.4)) sumar(ronda2, elegir('postres', fecha));
    if (tipo === 'comida' && r() < 0.45) sumar(ronda2, 'cafe');
    if (r() < 0.35) sumar(ronda2, elegir(bebida, fecha));
  }
  return ronda2.length ? [ronda1, ronda2] : [ronda1];
}

// ---- Hoy ----

// [mesa, estado, estado de barra o null, minutos atrás, líneas]. Los minutos son relativos a «ahora», como el seed.
const HOY = [
  // Cobradas (efectivo y tarjeta)
  [1, 'servido', null, 130, [{ slug: 'cana', cantidad: 2 }, { slug: 'croquetas', cantidad: 1 }, { slug: 'ternasco', cantidad: 2 }]],
  [3, 'servido', null, 120, [{ menu: ['borrajas', 'chilindron', 'flan'], cantidad: 2 }, { menu: ['ensaladilla', 'carrilleras', 'tarta-queso'], cantidad: 1 }]],
  [10, 'servido', null, 110, [{ slug: 'vermut', cantidad: 3 }, { slug: 'gildas', cantidad: 2 }, { slug: 'bravas', cantidad: 1 }]],
  [6, 'servido', null, 100, [{ slug: 'vino', cantidad: 2 }, { slug: 'entrecot', cantidad: 1 }, { slug: 'ajoarriero', cantidad: 1 }, { slug: 'huevos-rotos', cantidad: 1 }]],
  [16, 'servido', null, 90, [{ slug: 'cana', cantidad: 1 }, { slug: 'paquito', cantidad: 1 }]],
  // Abiertas: comiendo (servido sin cobrar)
  [2, 'servido', null, 70, [{ slug: 'agua', cantidad: 2 }, { slug: 'calamares', cantidad: 1 }, { slug: 'somarda', cantidad: 2 }]],
  [11, 'servido', null, 60, [{ slug: 'cana', cantidad: 4 }, { slug: 'bravas', cantidad: 2 }, { slug: 'longaniza', cantidad: 1 }, { slug: 'paquito', cantidad: 2 }]],
  [8, 'servido', null, 55, [{ menu: ['migas', 'hamburguesa', 'melocoton'], cantidad: 1 }, { menu: ['ensaladilla', 'chilindron', null], cantidad: 1 }]],
  // Abiertas: en cocina y barra
  [13, 'preparando', 'servido', 24, [{ slug: 'refresco', cantidad: 2 }, { slug: 'ternasco', cantidad: 1 }, { slug: 'carrilleras', cantidad: 1 }]],
  [5, 'preparando', 'servido', 14, [{ slug: 'vino', cantidad: 2 }, { slug: 'entrecot', cantidad: 1, nota: 'poco hecho' }, { slug: 'huevos-rotos', cantidad: 1 }]],
  [9, 'listo', 'listo', 9, [{ slug: 'cana', cantidad: 3 }, { slug: 'bravas', cantidad: 1 }, { slug: 'padron', cantidad: 1 }]],
  [7, 'recibido', null, 5, [{ menu: ['migas', 'ajoarriero', 'tarta-queso'], cantidad: 1 }, { menu: ['borrajas', 'chilindron', 'flan'], cantidad: 1 }]],
  [4, 'recibido', 'recibido', 3, [{ slug: 'agua', cantidad: 1 }, { slug: 'croquetas', cantidad: 1, nota: 'es celíaca' }, { slug: 'bocadillo-calamares', cantidad: 1 }]],
  [18, 'recibido', 'recibido', 2, [{ slug: 'vermut', cantidad: 2 }, { slug: 'cafe', cantidad: 1 }]],
];
// [mesa, método, minutos atrás]
const COBRADAS = [[1, 'tarjeta', 45], [3, 'efectivo', 40], [10, 'tarjeta', 35], [6, 'tarjeta', 20], [16, 'efectivo', 50]];

function generarHoy({ ahora, hoy, insertar, tpv }) {
  const hace = (min) => new Date(ahora.getTime() - min * 60_000).toISOString();
  const porMesa = new Map();
  for (const [mesa, estado, estadoBarra, minutos, lineas] of HOY) {
    const hecho = insertar({ mesa, estado, estadoBarra, enviado: hace(minutos), fecha: hoy, lineas });
    const m = porMesa.get(mesa) ?? { total: 0, numeros: [], desde: minutos };
    m.total += hecho.total;
    m.numeros.push(hecho.numero);
    m.desde = Math.max(m.desde, minutos);
    porMesa.set(mesa, m);
  }

  const cobro = db.prepare(
    `INSERT INTO cobros (restaurante_id, mesa, metodo, total_centimos, cobrado_en, fecha, puesto_id) VALUES ('${DEMO}', ?, ?, ?, ?, ?, ?)`,
  );
  const marcar = db.prepare('UPDATE pedidos SET cobro_id = ? WHERE numero = ?');
  const sesion = db.prepare(
    `INSERT INTO sesiones_mesa (restaurante_id, mesa, abierta_en, abierta_por, puesto_id, ultima_actividad, cerrada_en)
     VALUES ('${DEMO}', ?, ?, ?, ?, ?, ?)`,
  );
  const token = db.prepare('INSERT INTO tokens_sesion (token_hash, sesion_id, creado_en) VALUES (?, ?, ?)');
  const cobradas = new Map(COBRADAS.map(([mesa, metodo, min]) => [mesa, { metodo, min }]));

  for (const [mesa, m] of porMesa) {
    const abierta = hace(m.desde + 6);
    const c = cobradas.get(mesa);
    if (c) {
      const { lastInsertRowid } = cobro.run(mesa, c.metodo, m.total, hace(c.min), hoy, tpv[0] ?? null);
      for (const n of m.numeros) marcar.run(lastInsertRowid, n);
      sesion.run(mesa, abierta, 'qr', null, hace(c.min), hace(c.min)); // cobrar cierra la sesión
      continue;
    }
    // Mesas abiertas: unas las abrió el TPV al sentarlas y otras el primer escaneo del QR (auto_abrir).
    const porTpv = mesa % 3 === 0;
    const { lastInsertRowid } = sesion.run(mesa, abierta, porTpv ? 'tpv' : 'qr', porTpv ? tpv[0] ?? null : null, hace(Math.max(1, m.desde - 2)), null);
    for (let i = 0; i < 1 + (mesa % 3); i++) token.run(createHash('sha256').update(randomUUID()).digest('hex'), lastInsertRowid, abierta);
  }

  // La mesa 11 pide la cuenta (llamada pendiente); la 2 llamó al camarero y ya se le atendió.
  const llamada = db.prepare(`INSERT INTO llamadas (restaurante_id, mesa, tipo, creada_en, atendida_en) VALUES ('${DEMO}', ?, ?, ?, ?)`);
  llamada.run(11, 'cuenta', hace(2), null);
  llamada.run(2, 'camarero', hace(30), hace(28));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const inicio = Date.now();
  const resumen = cargarDemo();
  console.log(`Demo «${NOMBRE_DEMO}» cargada en ${process.env.DB_FILE || 'data.db'}: ${resumen.platos - 1} platos, `
    + `${resumen.dias} días, ${resumen.mesas} mesas servidas, ${resumen.pedidos} rondas (${Date.now() - inicio} ms).`);
}

/** Al arrancar: si el restaurante de prueba no tiene carta (base nueva o vacía), carga la demo. Devuelve true si la ha cargado. */
export function cargarDemoSiVacia(ahora = new Date()) {
  if (db.prepare('SELECT 1 FROM platos WHERE restaurante_id = ? LIMIT 1').get(DEMO)) return false;
  cargarDemo(ahora);
  return true;
}
