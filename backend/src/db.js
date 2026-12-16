import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// Por defecto, data.db queda dentro de backend/. DB_FILE=:memory: la deja en memoria (tests).
const archivoPorDefecto = fileURLToPath(new URL('../data.db', import.meta.url));

export const db = new DatabaseSync(process.env.DB_FILE || archivoPorDefecto);
db.exec('PRAGMA foreign_keys = ON');

// Una base de las etapas 1-4 no tiene restaurantes: no se convierte (plan, sección 5), se borra.
const columnasPlatos = db.prepare("SELECT name FROM pragma_table_info('platos')").all().map((c) => c.name);
if (columnasPlatos.length && !columnasPlatos.includes('restaurante_id')) {
  throw new Error('La base de datos es de antes de la etapa 5. Borra el archivo de DB_FILE (por defecto backend/data.db) y arranca de nuevo.');
}

// Restaurante fijo de la demo (decisiones 14 y 18).
export const DEMO = 'demo';

db.exec(`
CREATE TABLE IF NOT EXISTS restaurantes (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  mesas INTEGER NOT NULL,
  clave_cocina_hash TEXT,
  creado_en TEXT NOT NULL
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
  coste_centimos INTEGER NOT NULL,
  nota TEXT NOT NULL,
  analisis TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS lineas_pedido ON lineas(pedido_numero);
`);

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
