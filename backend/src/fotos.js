// Etapa 7 (plan 14, F37): foto de cada plato. Los bytes van en fotos_platos; el plato solo guarda la versión.
import { ErrorApi, cuerpoObjeto } from './app.js';
import { db } from './db.js';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAXIMO = 1024 * 1024; // 1 MB ya decodificado

// (Las fotos se sirven con X-Content-Type-Options: nosniff, que app.js pone en todas las respuestas.)
const fotoNoValida = () => new ErrorApi(400, 'foto_no_valida', 'La foto debe ser JPEG, PNG o WebP y pesar como mucho 1 MB.');

/** Lee un data URL de imagen. Devuelve { tipo, datos, dataUrl } o lanza 400 foto_no_valida. */
export function leerDataUrl(imagen) {
  const partes = typeof imagen === 'string' ? /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(imagen) : null;
  if (!partes || !TIPOS.includes(partes[1])) throw fotoNoValida();
  const datos = Buffer.from(partes[2], 'base64');
  if (datos.length === 0 || datos.length > MAXIMO) throw fotoNoValida();
  // Etapa 8: el tipo declarado tiene que coincidir con los bytes (no vale un HTML o un SVG disfrazado).
  if (!FIRMAS[partes[1]](datos)) throw fotoNoValida();
  return { tipo: partes[1], datos, dataUrl: imagen };
}

const empieza = (datos, bytes, desde = 0) => bytes.every((b, i) => datos[desde + i] === b);
const FIRMAS = {
  'image/jpeg': (d) => empieza(d, [0xff, 0xd8, 0xff]),
  'image/png': (d) => empieza(d, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/webp': (d) => empieza(d, [0x52, 0x49, 0x46, 0x46]) && empieza(d, [0x57, 0x45, 0x42, 0x50], 8), // RIFF....WEBP
};

const platoDelRestaurante = (rid, id) =>
  db.prepare('SELECT id FROM platos WHERE id = ? AND restaurante_id = ? AND oculto = 0').get(id, rid);
const noExistePlato = () => new ErrorApi(404, 'plato_no_existe', 'Ese plato no está en la carta.');

/** Guarda (o sustituye) la foto del plato y sube su versión para que la URL cambie. */
export function guardarFoto(rid, platoId, cuerpo, ahora = new Date()) {
  if (!platoDelRestaurante(rid, platoId)) throw noExistePlato();
  const { tipo, datos } = leerDataUrl(cuerpoObjeto(cuerpo).imagen);
  db.prepare(
    `INSERT INTO fotos_platos (plato_id, tipo, datos) VALUES (?, ?, ?)
     ON CONFLICT (plato_id) DO UPDATE SET tipo = excluded.tipo, datos = excluded.datos`,
  ).run(platoId, tipo, datos);
  db.prepare('UPDATE platos SET foto_version = ? WHERE id = ?').run(ahora.getTime(), platoId);
}

export function borrarFoto(rid, platoId) {
  if (!platoDelRestaurante(rid, platoId)) throw noExistePlato();
  db.prepare('DELETE FROM fotos_platos WHERE plato_id = ?').run(platoId);
  db.prepare('UPDATE platos SET foto_version = NULL WHERE id = ?').run(platoId);
}

/** Foto pública de un plato del restaurante, o 404 foto_no_existe. */
export function leerFoto(rid, platoId) {
  const foto = db.prepare(
    `SELECT f.tipo, f.datos FROM fotos_platos f JOIN platos p ON p.id = f.plato_id
     WHERE f.plato_id = ? AND p.restaurante_id = ?`,
  ).get(platoId, rid);
  if (!foto) throw new ErrorApi(404, 'foto_no_existe', 'Este plato no tiene foto.');
  return foto;
}

// ---- Logo del restaurante (Ajustes) ----

export const urlLogo = (rid, version) => (version ? `/api/r/${rid}/logo?v=${version}` : null);

/** Guarda (o sustituye) el logo del restaurante y sube su versión para que cambie la URL. */
export function guardarLogo(rid, cuerpo, ahora = new Date()) {
  const { tipo, datos } = leerDataUrl(cuerpoObjeto(cuerpo).imagen);
  db.prepare(
    `INSERT INTO logos_restaurantes (restaurante_id, tipo, datos) VALUES (?, ?, ?)
     ON CONFLICT (restaurante_id) DO UPDATE SET tipo = excluded.tipo, datos = excluded.datos`,
  ).run(rid, tipo, datos);
  db.prepare('UPDATE restaurantes SET logo_version = ? WHERE id = ?').run(ahora.getTime(), rid);
}

export function borrarLogo(rid) {
  db.prepare('DELETE FROM logos_restaurantes WHERE restaurante_id = ?').run(rid);
  db.prepare('UPDATE restaurantes SET logo_version = NULL WHERE id = ?').run(rid);
}

/** Logo público de un restaurante, o 404 logo_no_existe. */
export function leerLogo(rid) {
  const logo = db.prepare('SELECT tipo, datos FROM logos_restaurantes WHERE restaurante_id = ?').get(rid);
  if (!logo) throw new ErrorApi(404, 'logo_no_existe', 'Este restaurante no tiene logo.');
  return logo;
}
