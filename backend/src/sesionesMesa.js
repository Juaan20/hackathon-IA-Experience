// Etapa 10 (plan 18): sesiones de mesa. El QR (token fijo de la etapa 8) solo sirve para unirse a la mesa abierta;
// cada móvil recibe un token de sesión que vale mientras esa apertura siga abierta. Cobrar o «Cerrar mesa» la cierra,
// y 4 horas sin actividad (unirse, pedir o llamar) también.
import { createHash, randomBytes } from 'node:crypto';
import { ErrorApi } from './app.js';
import { comprobarMesa, pedidosAbiertos } from './cobros.js';
import { db } from './db.js';
import { exigirMesa } from './mesaSegura.js';
import { fechaMadrid } from './pedidos.js';

export const CADUCIDAD_MS = 4 * 3_600_000;
const huella = (token) => createHash('sha256').update(token).digest('hex');
const caducada = (sesion, ahora) => new Date(sesion.ultima_actividad).getTime() + CADUCIDAD_MS <= ahora.getTime();

const sesionNoValida = () =>
  new ErrorApi(403, 'sesion_no_valida', 'La mesa se ha cerrado. Escanea el QR para volver a pedir.');

const contarMoviles = (sesionId) => db.prepare('SELECT COUNT(*) AS n FROM tokens_sesion WHERE sesion_id = ?').get(sesionId).n;

/** Sesión tal como la devuelve la API. */
const montar = (s) => ({ id: s.id, mesa: s.mesa, abierta_en: s.abierta_en, abierta_por: s.abierta_por, moviles: contarMoviles(s.id) });

// Cierra la sesión: sus tokens dejan de valer y se borran (ya no sirven para nada).
function cerrarFila(id, ahora) {
  db.prepare('UPDATE sesiones_mesa SET cerrada_en = ? WHERE id = ? AND cerrada_en IS NULL').run(ahora.toISOString(), id);
  db.prepare('DELETE FROM tokens_sesion WHERE sesion_id = ?').run(id);
}

/** Sesión abierta de la mesa, o null. Si llevaba 4 horas sin actividad, se cierra aquí. */
export function sesionAbierta(rid, mesa, ahora = new Date()) {
  const sesion = db.prepare('SELECT * FROM sesiones_mesa WHERE restaurante_id = ? AND mesa = ? AND cerrada_en IS NULL ORDER BY id DESC LIMIT 1')
    .get(rid, mesa);
  if (!sesion) return null;
  if (caducada(sesion, ahora)) {
    cerrarFila(sesion.id, ahora);
    return null;
  }
  return sesion;
}

/**
 * Abre la mesa (idempotente). `por`: tpv | qr | dueno; `puesto`: el TPV que la abre, si lo hay.
 * Devuelve { nueva, sesion } con la Sesión de la API.
 */
export function abrirMesa(restaurante, mesa, { por, puesto = null } = {}, ahora = new Date()) {
  comprobarMesa(restaurante, mesa);
  const actual = sesionAbierta(restaurante.id, mesa, ahora);
  if (actual) return { nueva: false, sesion: montar(actual) };
  const momento = ahora.toISOString();
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO sesiones_mesa (restaurante_id, mesa, abierta_en, abierta_por, puesto_id, ultima_actividad)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(restaurante.id, mesa, momento, por, puesto?.id ?? null, momento);
  return { nueva: true, sesion: montar(db.prepare('SELECT * FROM sesiones_mesa WHERE id = ?').get(lastInsertRowid)) };
}

/**
 * Un móvil se une a la mesa con el token del QR (cabecera X-Mesa). Si la mesa está cerrada, la abre solo si el
 * restaurante tiene `auto_abrir`; si no, 409 mesa_cerrada. Devuelve { sesion: <token de sesión>, abierta_en }.
 */
export function unirse(req, mesa, ahora = new Date()) {
  const restaurante = req.restaurante;
  exigirMesa(req, mesa);
  comprobarMesa(restaurante, mesa);
  let sesion = sesionAbierta(restaurante.id, mesa, ahora);
  if (!sesion) {
    if (!restaurante.auto_abrir) {
      throw new ErrorApi(409, 'mesa_cerrada', 'La mesa aún no está abierta. Pide al camarero que la abra.');
    }
    const { sesion: abierta } = abrirMesa(restaurante, mesa, { por: 'qr' }, ahora);
    sesion = abierta;
  }
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO tokens_sesion (token_hash, sesion_id, creado_en) VALUES (?, ?, ?)').run(huella(token), sesion.id, ahora.toISOString());
  db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE id = ?').run(ahora.toISOString(), sesion.id);
  return { sesion: token, abierta_en: sesion.abierta_en };
}

/** «Cerrar mesa»: 409 cuenta_pendiente si queda algo sin cobrar. Repetir (o cerrar una mesa ya cerrada) da { ok: true }. */
export function cerrarMesa(restaurante, mesa, ahora = new Date()) {
  comprobarMesa(restaurante, mesa);
  if (pedidosAbiertos(restaurante.id, mesa, fechaMadrid(ahora)).length) {
    throw new ErrorApi(409, 'cuenta_pendiente', 'Esta mesa tiene algo sin cobrar. Cóbrala antes de cerrarla.');
  }
  cerrarSesionesDeMesa(restaurante.id, mesa, ahora);
  return { ok: true };
}

/** Cierra la sesión abierta de la mesa, si la hay (al cobrar). No comprueba la cuenta. */
export function cerrarSesionesDeMesa(rid, mesa, ahora = new Date()) {
  const abiertas = db.prepare('SELECT id FROM sesiones_mesa WHERE restaurante_id = ? AND mesa = ? AND cerrada_en IS NULL').all(rid, mesa);
  for (const { id } of abiertas) cerrarFila(id, ahora);
}

/**
 * Exige la cabecera X-Sesion: un token de una sesión abierta (y no caducada) de esta mesa y este restaurante.
 * Si no, 403 sesion_no_valida. Una mesa que no existe se deja pasar para que la ruta dé su error de siempre.
 * Con `actividad` (pedir, llamar), la sesión se da por usada ahora y no caduca hasta dentro de 4 horas.
 */
export function exigirSesion(req, mesa, { actividad = true } = {}, ahora = new Date()) {
  if (!Number.isInteger(mesa) || mesa < 1 || mesa > req.restaurante.mesas) return;
  const token = req.get('X-Sesion');
  if (typeof token !== 'string' || !token || token.length > 200) throw sesionNoValida();
  const sesion = db.prepare(
    'SELECT s.* FROM tokens_sesion t JOIN sesiones_mesa s ON s.id = t.sesion_id WHERE t.token_hash = ?',
  ).get(huella(token));
  if (!sesion || sesion.restaurante_id !== req.restaurante.id || sesion.mesa !== mesa || sesion.cerrada_en !== null) {
    throw sesionNoValida();
  }
  if (caducada(sesion, ahora)) {
    cerrarFila(sesion.id, ahora);
    throw sesionNoValida();
  }
  if (actividad) db.prepare('UPDATE sesiones_mesa SET ultima_actividad = ? WHERE id = ?').run(ahora.toISOString(), sesion.id);
}

/**
 * Un borrador solo se envía si la apertura de la mesa en la que se creó sigue abierta. Si se cobró o se cerró
 * (aunque otro grupo la haya vuelto a abrir), 403 sesion_no_valida: no se cuela en la cuenta de nadie.
 */
export function exigirMesaAbiertaDesde(rid, mesa, desde, ahora = new Date()) {
  const sesion = sesionAbierta(rid, mesa, ahora);
  if (!sesion || sesion.abierta_en > desde) throw sesionNoValida();
}

/**
 * Para la sala: Map mesa → { abierta_en, abierta_por, moviles } de las sesiones abiertas y no caducadas.
 * Solo lee (las caducadas se cierran al tocarlas).
 */
export function sesionesDeSala(rid, ahora = new Date()) {
  const filas = db.prepare(
    `SELECT s.mesa, s.abierta_en, s.abierta_por, s.ultima_actividad,
       (SELECT COUNT(*) FROM tokens_sesion t WHERE t.sesion_id = s.id) AS moviles
     FROM sesiones_mesa s WHERE s.restaurante_id = ? AND s.cerrada_en IS NULL ORDER BY s.id`,
  ).all(rid);
  const mapa = new Map();
  for (const f of filas) {
    if (!caducada(f, ahora)) mapa.set(f.mesa, { abierta_en: f.abierta_en, abierta_por: f.abierta_por, moviles: f.moviles });
  }
  return mapa;
}
