import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// Por defecto, data.db queda dentro de backend/. DB_FILE=:memory: la deja en memoria (tests).
const archivoPorDefecto = fileURLToPath(new URL('../data.db', import.meta.url));

export const db = new DatabaseSync(process.env.DB_FILE || archivoPorDefecto);
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS platos (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  alias TEXT NOT NULL,
  categoria TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  precio_centimos INTEGER NOT NULL,
  coste_centimos INTEGER NOT NULL,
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
CREATE INDEX IF NOT EXISTS pedidos_fecha ON pedidos(fecha);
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

export function leerPlatos() {
  const ingredientes = db.prepare('SELECT plato_id, nombre, alergenos FROM ingredientes ORDER BY id').all();
  return db
    .prepare('SELECT * FROM platos ORDER BY id')
    .all()
    .map((fila) => montar(fila, ingredientes.filter((i) => i.plato_id === fila.id)));
}
