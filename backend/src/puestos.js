// Etapa 9 (plan 17): puestos de trabajo del local (TPV, cocina y barra), cada uno con su código.
import { createHash } from 'node:crypto';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from './app.js';
import { coincideAsync, hashear } from './cuenta.js';
import { db } from './db.js';
import { fallosClave } from './limite.js';

// Plan 17.4: la barra se lleva desde el TPV, así que no hay puestos de barra.
export const TIPOS_PUESTO = ['tpv', 'cocina'];
const ORDEN = "CASE tipo WHEN 'tpv' THEN 1 WHEN 'cocina' THEN 2 ELSE 3 END";

const noExiste = () => new ErrorApi(404, 'puesto_no_existe', 'Ese puesto no existe.');
const repetida = () => new ErrorApi(409, 'clave_repetida', 'Ese código ya lo usa otro puesto. Elige uno distinto.');

/** Puesto tal como lo ve el dueño: nunca lleva el hash. */
export const puestoDelDueno = (p) => ({
  id: p.id, tipo: p.tipo, nombre: p.nombre, con_codigo: p.clave_hash !== null, ruta: `/r/${p.restaurante_id}/${p.tipo}`,
});

const filaDe = (rid, id) => db.prepare('SELECT * FROM puestos WHERE id = ? AND restaurante_id = ?').get(id, rid);

export const leerPuestos = (rid) =>
  db.prepare(`SELECT * FROM puestos WHERE restaurante_id = ? ORDER BY ${ORDEN}, id`).all(rid).map(puestoDelDueno);

function validarNombre(nombre) {
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 30) {
    throw datosNoValidos('El nombre del puesto admite de 1 a 30 caracteres.');
  }
  return nombre.trim();
}

function validarClave(clave) {
  if (typeof clave !== 'string' || clave.length < 8 || clave.length > 100) {
    throw datosNoValidos('El código del puesto debe tener de 8 a 100 caracteres.');
  }
  return clave;
}

/** 409 clave_repetida si otro puesto del restaurante (salvo los de `excepto`) ya usa ese código. */
async function comprobarRepetida(rid, clave, excepto = []) {
  const otros = db.prepare('SELECT id, clave_hash FROM puestos WHERE restaurante_id = ? AND clave_hash IS NOT NULL').all(rid)
    .filter((p) => !excepto.includes(p.id));
  for (const p of otros) {
    if (await coincideAsync(clave, p.clave_hash)) throw repetida();
  }
}

export async function crearPuesto(rid, cuerpo, ahora = new Date()) {
  const { tipo, nombre, clave } = cuerpoObjeto(cuerpo);
  if (!TIPOS_PUESTO.includes(tipo)) throw datosNoValidos('El tipo de puesto debe ser «tpv» o «cocina» (la barra va en el TPV).');
  const limpio = validarNombre(nombre);
  const conClave = clave !== undefined && clave !== null;
  if (conClave) {
    validarClave(clave);
    await comprobarRepetida(rid, clave);
  }
  const { lastInsertRowid } = db.prepare('INSERT INTO puestos (restaurante_id, tipo, nombre, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?)')
    .run(rid, tipo, limpio, conClave ? hashear(clave) : null, ahora.toISOString());
  return puestoDelDueno(filaDe(rid, Number(lastInsertRowid)));
}

/** Cambia el nombre y/o el código. Con código nuevo, el anterior deja de valer al momento. */
export async function actualizarPuesto(rid, id, cuerpo) {
  const { nombre, clave } = cuerpoObjeto(cuerpo);
  const actual = filaDe(rid, id);
  if (!actual) throw noExiste();
  if (nombre === undefined && clave === undefined) throw datosNoValidos('Indica el nombre o el código del puesto.');
  const limpio = nombre === undefined ? actual.nombre : validarNombre(nombre);
  let hash = actual.clave_hash;
  if (clave !== undefined) {
    validarClave(clave);
    await comprobarRepetida(rid, clave, [id]);
    hash = hashear(clave);
  }
  db.prepare('UPDATE puestos SET nombre = ?, clave_hash = ? WHERE id = ?').run(limpio, hash, id);
  return puestoDelDueno(filaDe(rid, id));
}

/** Borra el puesto. El local no se puede quedar sin TPV, sin cocina ni sin barra. */
export function borrarPuesto(rid, id) {
  const actual = filaDe(rid, id);
  if (!actual) throw noExiste();
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM puestos WHERE restaurante_id = ? AND tipo = ?').get(rid, actual.tipo);
  if (n <= 1) throw new ErrorApi(409, 'ultimo_puesto', 'Es el último puesto de este tipo: el local no se puede quedar sin él.');
  db.prepare('DELETE FROM puestos WHERE id = ?').run(id);
  return { ok: true };
}

/** Compatibilidad (PUT /api/dueno/clave-cocina): pone el mismo código a todos los puestos de cocina. */
export async function guardarClaveCocina(rid, cuerpo) {
  const { clave } = cuerpoObjeto(cuerpo);
  if (typeof clave !== 'string' || clave.length < 8 || clave.length > 100) {
    throw datosNoValidos('La contraseña de cocina debe tener de 8 a 100 caracteres.');
  }
  const cocinas = db.prepare("SELECT id FROM puestos WHERE restaurante_id = ? AND tipo = 'cocina'").all(rid).map((p) => p.id);
  await comprobarRepetida(rid, clave, cocinas);
  db.prepare("UPDATE puestos SET clave_hash = ? WHERE restaurante_id = ? AND tipo = 'cocina'").run(hashear(clave), rid);
}

// ---- Acceso de puesto (cabecera X-Clave) ----

// scrypt tarda decenas de ms y cocina consulta cada 2,5 s: se recuerdan los aciertos. La entrada lleva el id
// y el hash guardado del puesto, así que al cambiar su código (o borrarlo) deja de valer sola.
const aciertos = new Set();
const MAX_ACIERTOS = 5000;

const MENSAJES = {
  tpv: 'El código del TPV no es correcto.',
  cocina: 'La contraseña de cocina no es correcta.',
  barra: 'La contraseña de barra no es correcta.',
};

/** Puesto de ese tipo del restaurante cuyo código es `clave`, o 401 clave_incorrecta. Con límite de fallos por IP. */
export async function identificarPuesto(req, restaurante, tipo) {
  // Etapa 8: tras 10 fallos en un minuto desde la misma IP, ni se comprueba (contra la fuerza bruta).
  if (fallosClave.bloqueado(req)) {
    throw new ErrorApi(429, 'demasiados_intentos', 'Demasiados intentos con la contraseña. Espera un minuto.');
  }
  const clave = String(req.get('X-Clave') ?? '').slice(0, 200);
  const huella = createHash('sha256').update(clave).digest('hex');
  // `tipo` puede ser una lista: la barra acepta también el código del TPV, porque la barra se lleva desde el TPV (plan 17.4).
  const tipos = [].concat(tipo);
  const candidatos = clave
    ? db.prepare(
      `SELECT id, tipo, nombre, clave_hash FROM puestos
       WHERE restaurante_id = ? AND tipo IN (${tipos.map(() => '?').join(', ')}) AND clave_hash IS NOT NULL ORDER BY id`,
    ).all(restaurante.id, ...tipos)
    : [];
  const entradaDe = (p) => `${p.id}|${p.clave_hash}|${huella}`;
  let puesto = candidatos.find((p) => aciertos.has(entradaDe(p)));
  for (const p of candidatos) {
    if (puesto) break;
    if (await coincideAsync(clave, p.clave_hash)) puesto = p;
  }
  if (!puesto) {
    fallosClave.fallo(req);
    throw new ErrorApi(401, 'clave_incorrecta', MENSAJES[tipos[0]] ?? 'El código no es correcto.');
  }
  if (aciertos.size >= MAX_ACIERTOS) aciertos.clear();
  aciertos.add(entradaDe(puesto));
  return { id: puesto.id, tipo: puesto.tipo, nombre: puesto.nombre };
}
