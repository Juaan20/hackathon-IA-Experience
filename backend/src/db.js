import { renameSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// Por defecto, data.db queda dentro de backend/. DB_FILE=:memory: la deja en memoria (tests).
const archivoPorDefecto = fileURLToPath(new URL('../data.db', import.meta.url));
const archivo = process.env.DB_FILE || archivoPorDefecto;

const esAntigua = (base) => {
  const columnas = base.prepare("SELECT name FROM pragma_table_info('platos')").all().map((c) => c.name);
  return columnas.length > 0 && !columnas.includes('restaurante_id');
};

// Una base de las etapas 1-4 no tiene restaurantes: no se convierte (plan, sección 5). Se aparta como copia y se crea otra.
function abrir() {
  const base = new DatabaseSync(archivo);
  if (archivo === ':memory:' || !esAntigua(base)) return base;
  base.close();
  const copia = `${archivo}.antes-etapa5-${Date.now()}.db`;
  renameSync(archivo, copia);
  console.warn(`La base de datos era de antes de la etapa 5: se ha guardado como ${copia} y se crea una nueva.`);
  return new DatabaseSync(archivo);
}

export const db = abrir();
db.exec('PRAGMA foreign_keys = ON');

// Restaurante de la cuenta de prueba (decisiones 14 y 18). Es el de las rutas /api sin :rid.
export const DEMO = 'lacomanda';

db.exec(`
CREATE TABLE IF NOT EXISTS restaurantes (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  mesas INTEGER NOT NULL,
  clave_cocina_hash TEXT,
  creado_en TEXT NOT NULL,
  cocina_usuario TEXT
);
CREATE TABLE IF NOT EXISTS duenos (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  restaurante_id TEXT NOT NULL UNIQUE REFERENCES restaurantes(id),
  creado_en TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sesiones (
  token_hash TEXT PRIMARY KEY,
  dueno_id INTEGER NOT NULL REFERENCES duenos(id) ON DELETE CASCADE,
  caduca_en TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS categorias (
  id INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  nombre TEXT NOT NULL,
  orden INTEGER NOT NULL,
  UNIQUE (restaurante_id, nombre)
);
CREATE TABLE IF NOT EXISTS platos (
  id INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  categoria_id INTEGER NOT NULL REFERENCES categorias(id),
  nombre TEXT NOT NULL,
  alias TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  precio_centimos INTEGER NOT NULL,
  coste_centimos INTEGER,
  trazas TEXT NOT NULL,
  ficha_revisada INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ingredientes (
  id INTEGER PRIMARY KEY,
  plato_id INTEGER NOT NULL REFERENCES platos(id),
  nombre TEXT NOT NULL,
  alergenos TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pedidos (
  numero INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  codigo TEXT NOT NULL UNIQUE,
  mesa INTEGER NOT NULL,
  estado TEXT NOT NULL,
  alergenos_marcados TEXT NOT NULL,
  requiere_aviso INTEGER NOT NULL,
  modo TEXT NOT NULL,
  creado_en TEXT NOT NULL,
  enviado_en TEXT,
  fecha TEXT,
  aviso_visto_en TEXT,
  cobro_id INTEGER REFERENCES cobros(id)
);
CREATE INDEX IF NOT EXISTS pedidos_fecha ON pedidos(restaurante_id, fecha);
CREATE TABLE IF NOT EXISTS cobros (
  id INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  mesa INTEGER NOT NULL,
  metodo TEXT NOT NULL,
  total_centimos INTEGER NOT NULL,
  cobrado_en TEXT NOT NULL,
  fecha TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cobros_fecha ON cobros(restaurante_id, fecha);
CREATE TABLE IF NOT EXISTS lineas (
  id INTEGER PRIMARY KEY,
  pedido_numero INTEGER NOT NULL REFERENCES pedidos(numero) ON DELETE CASCADE,
  plato_id INTEGER NOT NULL REFERENCES platos(id),
  cantidad INTEGER NOT NULL,
  precio_centimos INTEGER NOT NULL,
  coste_centimos INTEGER,
  nota TEXT NOT NULL,
  analisis TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lineas_pedido ON lineas(pedido_numero);
CREATE TABLE IF NOT EXISTS llamadas (
  id INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  mesa INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  creada_en TEXT NOT NULL,
  atendida_en TEXT
);
CREATE INDEX IF NOT EXISTS llamadas_mesa ON llamadas(restaurante_id, mesa);
CREATE TABLE IF NOT EXISTS puestos (
  id INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  tipo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  clave_hash TEXT,
  creado_en TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS puestos_restaurante ON puestos(restaurante_id, tipo);
CREATE TABLE IF NOT EXISTS fotos_platos (
  plato_id INTEGER PRIMARY KEY REFERENCES platos(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  datos BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS logos_restaurantes (
  restaurante_id TEXT PRIMARY KEY REFERENCES restaurantes(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  datos BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS sesiones_mesa (
  id INTEGER PRIMARY KEY,
  restaurante_id TEXT NOT NULL REFERENCES restaurantes(id),
  mesa INTEGER NOT NULL,
  abierta_en TEXT NOT NULL,
  abierta_por TEXT NOT NULL,
  puesto_id INTEGER REFERENCES puestos(id) ON DELETE SET NULL,
  ultima_actividad TEXT NOT NULL,
  cerrada_en TEXT
);
CREATE INDEX IF NOT EXISTS sesiones_mesa_abiertas ON sesiones_mesa(restaurante_id, mesa, cerrada_en);
CREATE TABLE IF NOT EXISTS tokens_sesion (
  token_hash TEXT PRIMARY KEY,
  sesion_id INTEGER NOT NULL REFERENCES sesiones_mesa(id) ON DELETE CASCADE,
  creado_en TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tokens_sesion_sesion ON tokens_sesion(sesion_id);
`);

// Añade una columna si la base es de antes de que existiera.
// Devuelve true si la ha añadido ahora.
function anadirColumna(tabla, columna, definicion) {
  if (!db.prepare(`SELECT name FROM pragma_table_info('${tabla}')`).all().some((c) => c.name === columna)) {
    db.exec(`ALTER TABLE ${tabla} ADD COLUMN ${columna} ${definicion}`);
    return true;
  }
  return false;
}

// Etapa 6 (plan 13.2): marca, zonas, menú del día, destino, agotado, plato oculto y barra.
anadirColumna('restaurantes', 'color', "TEXT NOT NULL DEFAULT 'azul'");
anadirColumna('restaurantes', 'lema', "TEXT NOT NULL DEFAULT ''");
anadirColumna('restaurantes', 'zonas', 'TEXT');
anadirColumna('restaurantes', 'menu_dia', 'TEXT');
anadirColumna('categorias', 'destino', "TEXT NOT NULL DEFAULT 'cocina'");
anadirColumna('platos', 'agotado', 'INTEGER NOT NULL DEFAULT 0');
anadirColumna('platos', 'oculto', 'INTEGER NOT NULL DEFAULT 0');
// Dieta declarada por el dueño: se muestra como pictograma en la ficha del plato (no son alérgenos).
const nuevaColumnaDieta = anadirColumna('platos', 'vegano', 'INTEGER NOT NULL DEFAULT 0')
  | anadirColumna('platos', 'vegetariano', 'INTEGER NOT NULL DEFAULT 0');

// Platos de la demo de El Somarda que llevan marcada la dieta (se usan al sembrar y al rellenar una base antigua).
export const DIETAS_DEMO = {
  veganos: ['Borrajas con patata', 'Pimientos de Padrón', 'Melocotón con vino', 'Caña de cerveza', 'Copa de garnacha', 'Vermut de grifo', 'Agua mineral', 'Refresco'],
  vegetarianos: ['Patatas bravas', 'Tortilla de patata', 'Tarta de queso', 'Torrija caramelizada', 'Flan de huevo casero', 'Café'],
};

// Rellena la dieta de los platos de la demo en una base que ya tenía la carta cargada pero sin las marcas.
function rellenarDietasDemo(soloSiVacio) {
  const platos = db.prepare('SELECT id, nombre, vegano, vegetariano FROM platos WHERE restaurante_id = ?').all(DEMO);
  if (!platos.length) return;
  if (soloSiVacio && platos.some((p) => p.vegano || p.vegetariano)) return;
  const veganos = new Set(DIETAS_DEMO.veganos);
  const vegetarianos = new Set(DIETAS_DEMO.vegetarianos);
  const actualizar = db.prepare('UPDATE platos SET vegano = ?, vegetariano = ? WHERE id = ?');
  for (const p of platos) {
    const vegano = veganos.has(p.nombre) ? 1 : 0;
    const vegetariano = vegano || vegetarianos.has(p.nombre) ? 1 : 0;
    if (!vegano && !vegetariano) continue;
    if (p.vegano !== vegano || p.vegetariano !== vegetariano) actualizar.run(vegano, vegetariano, p.id);
  }
}
rellenarDietasDemo(!nuevaColumnaDieta);
anadirColumna('pedidos', 'estado_barra', 'TEXT');
anadirColumna('lineas', 'menu_dia', 'INTEGER NOT NULL DEFAULT 0');
// Etapa 7 (plan 14): versión de la foto del plato (NULL = sin foto). Los bytes van en fotos_platos.
anadirColumna('platos', 'foto_version', 'INTEGER');
// Logo del restaurante: versión para la URL (NULL = sin logo). Los bytes van en logos_restaurantes.
anadirColumna('restaurantes', 'logo_version', 'INTEGER');
// Etapa 8 (plan 15): secreto con el que se firman los tokens de los QR de mesa. Se crea solo (mesaSegura.js).
anadirColumna('restaurantes', 'secreto_mesas', 'TEXT');
// Etapa 8: «aviso visto» propio de barra (aviso_visto_en queda para cocina).
anadirColumna('pedidos', 'aviso_visto_barra_en', 'TEXT');

// Bases creadas antes de la cuenta de cocina: se les añade la columna del usuario.
if (!db.prepare("SELECT name FROM pragma_table_info('restaurantes')").all().some((c) => c.name === 'cocina_usuario')) {
  db.exec('ALTER TABLE restaurantes ADD COLUMN cocina_usuario TEXT');
}

// Bases creadas antes de la cuenta de la mesa (F25): los pedidos reciben la columna del cobro.
if (!db.prepare("SELECT name FROM pragma_table_info('pedidos')").all().some((c) => c.name === 'cobro_id')) {
  db.exec('ALTER TABLE pedidos ADD COLUMN cobro_id INTEGER REFERENCES cobros(id)');
}

// El restaurante de prueba se llamaba "demo": se le cambia el id en todas las tablas que lo usan.
if (db.prepare("SELECT 1 FROM restaurantes WHERE id = 'demo'").get() && !db.prepare('SELECT 1 FROM restaurantes WHERE id = ?').get(DEMO)) {
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  db.prepare("UPDATE restaurantes SET id = ? WHERE id = 'demo'").run(DEMO);
  for (const tabla of ['duenos', 'categorias', 'platos', 'pedidos', 'cobros', 'llamadas', 'puestos']) {
    db.prepare(`UPDATE ${tabla} SET restaurante_id = ? WHERE restaurante_id = 'demo'`).run(DEMO);
  }
  db.exec('COMMIT');
  db.exec('PRAGMA foreign_keys = ON');
}

// Etapa 9 (plan 17.2): qué TPV cobró. NULL si cobró el jefe (o si se borró el puesto).
anadirColumna('cobros', 'puesto_id', 'INTEGER REFERENCES puestos(id) ON DELETE SET NULL');

// Etapa 10 (plan 18.1): «Abrir la mesa al escanear el QR». Los restaurantes nacen sin ella; el de prueba la tiene
// (seed). En una base que ya existía, el de prueba la recibe solo al crear la columna: si luego el dueño la quita,
// no se le vuelve a poner.
if (anadirColumna('restaurantes', 'auto_abrir', 'INTEGER NOT NULL DEFAULT 0')) {
  db.prepare('UPDATE restaurantes SET auto_abrir = 1 WHERE id = ?').run(DEMO);
}

/**
 * Etapa 9: cada restaurante sin puestos recibe «TPV 1», «Cocina» y «Barra». Cocina y barra heredan la
 * contraseña de cocina de antes (así nada deja de funcionar); el TPV nace sin código. Se puede repetir.
 */
export function migrarPuestos(ahora = new Date()) {
  const sinPuestos = db.prepare(
    'SELECT id, clave_cocina_hash FROM restaurantes r WHERE NOT EXISTS (SELECT 1 FROM puestos p WHERE p.restaurante_id = r.id)',
  ).all();
  if (!sinPuestos.length) return;
  const puesto = db.prepare('INSERT INTO puestos (restaurante_id, tipo, nombre, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?)');
  enTransaccion(() => {
    for (const r of sinPuestos) {
      puesto.run(r.id, 'tpv', 'TPV 1', null, ahora.toISOString());
      puesto.run(r.id, 'cocina', 'Cocina', r.clave_cocina_hash, ahora.toISOString());
    }
  });
}

// Plan 17.4: la barra se lleva desde el TPV; ya no hay puestos de barra. Los que hubiera se quitan
// (sus cobros, si alguno, quedan con puesto_id NULL por ON DELETE SET NULL).
export function quitarPuestosBarra() {
  db.prepare("DELETE FROM puestos WHERE tipo = 'barra'").run();
}

// Ejecuta fn dentro de una transacción: todo o nada.
export function enTransaccion(fn) {
  db.exec('BEGIN');
  try {
    const resultado = fn();
    db.exec('COMMIT');
    return resultado;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

migrarPuestos();
quitarPuestosBarra();

// Mesas del local. Las mesas válidas van de 1 a MESAS.
export const MESAS = 15;

function montar(fila, ingredientes) {
  return {
    ...fila,
    alias: JSON.parse(fila.alias),
    trazas: JSON.parse(fila.trazas),
    ficha_revisada: fila.ficha_revisada === 1,
    agotado: fila.agotado === 1,
    oculto: fila.oculto === 1,
    vegano: fila.vegano === 1,
    vegetariano: fila.vegetariano === 1,
    ingredientes: ingredientes.map((i) => ({ nombre: i.nombre, alergenos: JSON.parse(i.alergenos) })),
  };
}

/**
 * Platos de un restaurante, con sus ingredientes. Sin argumento, los de la demo.
 * El plato oculto «Menú del día» solo sale con { ocultos: true }.
 */
export function leerPlatos(restauranteId = DEMO, { ocultos = false } = {}) {
  const ingredientes = db
    .prepare(
      `SELECT i.plato_id, i.nombre, i.alergenos FROM ingredientes i JOIN platos p ON p.id = i.plato_id
       WHERE p.restaurante_id = ? ORDER BY i.id`,
    )
    .all(restauranteId);
  return db
    .prepare('SELECT * FROM platos WHERE restaurante_id = ? AND (oculto = 0 OR ?) ORDER BY id')
    .all(restauranteId, Number(ocultos))
    .map((fila) => montar(fila, ingredientes.filter((i) => i.plato_id === fila.id)));
}
