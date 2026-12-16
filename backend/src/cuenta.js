// Etapa 5: hash con scrypt, sesiones, registro y login (plan, secciones 5 y 7.1).
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { ErrorApi, datosNoValidos } from './app.js';
import { db, enTransaccion } from './db.js';

const LONGITUD = 64;

/** Devuelve "sal:hash" en hexadecimal. */
export function hashear(texto) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(texto, sal, LONGITUD).toString('hex')}`;
}

/** Compara en tiempo constante. Un hash nulo o mal formado nunca coincide. */
export function coincide(texto, guardado) {
  const [sal, hash] = String(guardado ?? '').split(':');
  if (!sal || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  if (esperado.length !== LONGITUD) return false;
  return timingSafeEqual(scryptSync(texto, Buffer.from(sal, 'hex'), LONGITUD), esperado);
}

// En producción, sin un valor de 12 caracteres o más el servidor no arranca; en local, vale el de por defecto.
function secreto(nombre, porDefecto) {
  const valor = process.env[nombre];
  if (process.env.NODE_ENV !== 'production') return valor || porDefecto;
  if (!valor || valor.length < 12) throw new Error(`${nombre} es obligatoria y de 12 caracteres o más.`);
  return valor;
}

/** Clave de cocina del restaurante demo. */
export const clavePersonal = () => secreto('CLAVE_PERSONAL', 'cocina-local');

/** Contraseña de la cuenta de prueba (por defecto 1234). Si es igual a la de cocina, quien la tenga puede ver los márgenes: solo se avisa. */
export function contrasenaDemo() {
  const contrasena = process.env.CONTRASENA_DEMO || '1234';
  if (contrasena === clavePersonal()) console.warn('Aviso: CONTRASENA_DEMO es igual a CLAVE_PERSONAL; con la clave de cocina se puede entrar en la cuenta.');
  return contrasena;
}

// ---- Sesiones ----

export const COOKIE = 'sesion';
const DURACION_MS = 7 * 24 * 3_600_000;
const huella = (token) => createHash('sha256').update(token).digest('hex');
const sesionNoValida = () => new ErrorApi(401, 'sesion_no_valida', 'Tu sesión ha caducado. Vuelve a entrar.');

export const opcionesCookie = () => ({
  httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', maxAge: DURACION_MS,
});

function crearSesion(duenoId, ahora) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sesiones WHERE caduca_en < ?').run(ahora.toISOString());
  db.prepare('INSERT INTO sesiones (token_hash, dueno_id, caduca_en) VALUES (?, ?, ?)')
    .run(huella(token), duenoId, new Date(ahora.getTime() + DURACION_MS).toISOString());
  return token;
}

// Express no lee cookies sin cookie-parser: basta con buscar la nuestra.
function tokenDe(req) {
  for (const trozo of (req.get('Cookie') ?? '').split(';')) {
    const [nombre, ...valor] = trozo.trim().split('=');
    if (nombre === COOKIE) return valor.join('=');
  }
  return null;
}

/** Dueño de la sesión de la petición, con su restaurante, o 401 sesion_no_valida. */
export function duenoDeSesion(req, ahora = new Date()) {
  const token = tokenDe(req);
  if (!token) throw sesionNoValida();
  const dueno = db.prepare(
    `SELECT d.id, d.email, d.restaurante_id FROM sesiones s JOIN duenos d ON d.id = s.dueno_id
     WHERE s.token_hash = ? AND s.caduca_en > ?`,
  ).get(huella(token), ahora.toISOString());
  if (!dueno) throw sesionNoValida();
  return dueno;
}

export function cerrarSesion(req) {
  const token = tokenDe(req);
  if (token) db.prepare('DELETE FROM sesiones WHERE token_hash = ?').run(huella(token));
}

// ---- Cuenta ----

/** Objeto Cuenta (plan 7.3). */
export function leerCuenta(duenoId) {
  const fila = db.prepare(
    `SELECT d.email, r.id, r.nombre, r.mesas, r.clave_cocina_hash FROM duenos d JOIN restaurantes r ON r.id = d.restaurante_id
     WHERE d.id = ?`,
  ).get(duenoId);
  return {
    email: fila.email,
    restaurante: { id: fila.id, nombre: fila.nombre, mesas: fila.mesas, clave_cocina_creada: fila.clave_cocina_hash !== null },
  };
}

const texto = (valor, min, max, mensaje) => {
  if (typeof valor !== 'string' || valor.trim().length < min || valor.length > max) throw datosNoValidos(mensaje);
  return valor.trim();
};
export const validarMesas = (mesas) => {
  if (!Number.isInteger(mesas) || mesas < 1 || mesas > 100) throw datosNoValidos('Las mesas van de 1 a 100.');
  return mesas;
};
export const validarNombreRestaurante = (nombre) => texto(nombre, 1, 60, 'El nombre del restaurante admite de 1 a 60 caracteres.');

function validarCredenciales({ email, password }) {
  const limpio = texto(email, 3, 120, 'El email no es válido.').toLowerCase();
  if (!limpio.includes('@')) throw datosNoValidos('El email no es válido.');
  if (typeof password !== 'string' || password.length < 10 || password.length > 200) {
    throw datosNoValidos('La contraseña debe tener de 10 a 200 caracteres.');
  }
  return { email: limpio, password };
}

// 8 caracteres [a-z0-9] (decisión 18). Un sesgo mínimo del módulo no importa aquí.
const ALFABETO = 'abcdefghijklmnopqrstuvwxyz0123456789';
function nuevoId() {
  for (;;) {
    const id = [...randomBytes(8)].map((b) => ALFABETO[b % ALFABETO.length]).join('');
    if (!db.prepare('SELECT 1 FROM restaurantes WHERE id = ?').get(id)) return id;
  }
}

export const CATEGORIAS_INICIALES = ['Entrantes', 'Principales', 'Postres', 'Bebidas'];

/** Crea dueño, restaurante y sus 4 categorías. Devuelve { cuenta, token }. */
export function registrar(cuerpo, ahora = new Date()) {
  const { email, password } = validarCredenciales(cuerpo);
  const nombre = validarNombreRestaurante(cuerpo.restaurante);
  const mesas = validarMesas(cuerpo.mesas);
  if (db.prepare('SELECT 1 FROM duenos WHERE email = ?').get(email)) {
    throw new ErrorApi(409, 'email_ya_registrado', 'Ya hay una cuenta con ese email.');
  }
  return enTransaccion(() => {
    const id = nuevoId();
    const creado = ahora.toISOString();
    db.prepare('INSERT INTO restaurantes (id, nombre, mesas, clave_cocina_hash, creado_en) VALUES (?, ?, ?, NULL, ?)')
      .run(id, nombre, mesas, creado);
    const { lastInsertRowid } = db
      .prepare('INSERT INTO duenos (email, password_hash, restaurante_id, creado_en) VALUES (?, ?, ?, ?)')
      .run(email, hashear(password), id, creado);
    const categoria = db.prepare('INSERT INTO categorias (restaurante_id, nombre, orden) VALUES (?, ?, ?)');
    CATEGORIAS_INICIALES.forEach((c, i) => categoria.run(id, c, i + 1));
    const duenoId = Number(lastInsertRowid);
    return { cuenta: leerCuenta(duenoId), token: crearSesion(duenoId, ahora) };
  });
}

// Hash de relleno: si el email no existe se calcula igual, para que la respuesta tarde lo mismo.
let relleno;

/** Comprueba email y contraseña. Devuelve { cuenta, token } o 401 credenciales_incorrectas. */
export function entrar(cuerpo, ahora = new Date()) {
  const { email, password } = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const dueno = typeof email === 'string'
    ? db.prepare('SELECT id, password_hash FROM duenos WHERE email = ?').get(email.trim().toLowerCase())
    : undefined;
  relleno ??= hashear('relleno');
  const valida = coincide(typeof password === 'string' ? password : '', dueno?.password_hash ?? relleno);
  if (!dueno || !valida) throw new ErrorApi(401, 'credenciales_incorrectas', 'El email o la contraseña no son correctos.');
  return { cuenta: leerCuenta(dueno.id), token: crearSesion(dueno.id, ahora) };
}
