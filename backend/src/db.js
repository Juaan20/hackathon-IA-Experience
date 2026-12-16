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
  aviso_visto_en TEXT
);
CREATE INDEX IF NOT EXISTS pedidos_fecha ON pedidos(restaurante_id, fecha);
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
`);

// Bases creadas antes de la cuenta de cocina: se les añade la columna del usuario.
if (!db.prepare("SELECT name FROM pragma_table_info('restaurantes')").all().some((c) => c.name === 'cocina_usuario')) {
  db.exec('ALTER TABLE restaurantes ADD COLUMN cocina_usuario TEXT');
}

// El restaurante de prueba se llamaba "demo": se le cambia el id en todas las tablas que lo usan.
if (db.prepare("SELECT 1 FROM restaurantes WHERE id = 'demo'").get() && !db.prepare('SELECT 1 FROM restaurantes WHERE id = ?').get(DEMO)) {
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  db.prepare("UPDATE restaurantes SET id = ? WHERE id = 'demo'").run(DEMO);
  for (const tabla of ['duenos', 'categorias', 'platos', 'pedidos']) {
    db.prepare(`UPDATE ${tabla} SET restaurante_id = ? WHERE restaurante_id = 'demo'`).run(DEMO);
  }
  db.exec('COMMIT');
  db.exec('PRAGMA foreign_keys = ON');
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

// Mesas del local. Las mesas válidas van de 1 a MESAS.
export const MESAS = 15;

function montar(fila, ingredientes) {
  return {
    ...fila,
    alias: JSON.parse(fila.alias),
    trazas: JSON.parse(fila.trazas),
    ficha_revisada: fila.ficha_revisada === 1,
    ingredientes: ingredientes.map((i) => ({ nombre: i.nombre, alergenos: JSON.parse(i.alergenos) })),
  };
}

/** Platos de un restaurante, con sus ingredientes. Sin argumento, los de la demo. */
export function leerPlatos(restauranteId = DEMO) {
  const ingredientes = db
    .prepare(
      `SELECT i.plato_id, i.nombre, i.alergenos FROM ingredientes i JOIN platos p ON p.id = i.plato_id
       WHERE p.restaurante_id = ? ORDER BY i.id`,
    )
    .all(restauranteId);
  return db
    .prepare('SELECT * FROM platos WHERE restaurante_id = ? ORDER BY id')
    .all(restauranteId)
    .map((fila) => montar(fila, ingredientes.filter((i) => i.plato_id === fila.id)));
}
