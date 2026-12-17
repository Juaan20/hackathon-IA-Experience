// Etapa 5: hash con scrypt, sesiones, registro y login (plan, secciones 5 y 7.1).
import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { ErrorApi, datosNoValidos } from './app.js';
import { correoConfigurado } from './correoConfig.js';
import { DEMO, db, enTransaccion } from './db.js';
import { reinicioDemoDisponible } from './reinicioDemo.js';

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

const scryptAsync = promisify(scrypt);

/**
 * Igual que `coincide`, pero sin bloquear el servidor mientras calcula (etapa 8): scrypt tarda decenas de ms
 * y con la versión síncrona unas cuantas contraseñas falsas por segundo congelaban a todos los demás.
 */
export async function coincideAsync(texto, guardado) {
  const [sal, hash] = String(guardado ?? '').split(':');
  if (!sal || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  if (esperado.length !== LONGITUD) return false;
  return timingSafeEqual(await scryptAsync(texto, Buffer.from(sal, 'hex'), LONGITUD), esperado);
}

// Etapa 8: en producción, sin variables de entorno, la cuenta de prueba y su cocina quedan con contraseñas
// aleatorias que nadie conoce (no se puede entrar). En desarrollo y en la demo siguen siendo 1234 y cocina1234.
const enProduccion = () => process.env.NODE_ENV === 'production';
const aleatoria = randomBytes(24).toString('base64url');

/** Contraseña de cocina con la que nace el restaurante de prueba. Después la cambia su dueño en Ajustes, como cualquier otro. */
export const COCINA_PRUEBA = {
  get clave() {
    return process.env.CLAVE_COCINA_DEMO || (enProduccion() ? aleatoria : 'cocina1234');
  },
};

/**
 * Etapa 9 (plan 17.2): puestos con los que nace el restaurante de prueba. En producción sin CLAVE_COCINA_DEMO,
 * cada uno con su código aleatorio (distinto de los demás) que nadie conoce.
 */
export const PUESTOS_PRUEBA = [
  ['tpv', 'TPV 1', 'tpv1demo'], ['tpv', 'TPV 2', 'tpv2demo'], ['cocina', 'Cocina', null],
].map(([tipo, nombre, fija]) => {
  const azar = randomBytes(24).toString('base64url');
  return {
    tipo,
    nombre,
    get clave() {
      if (fija === null) return COCINA_PRUEBA.clave;
      return enProduccion() && !process.env.CLAVE_COCINA_DEMO ? azar : fija;
    },
  };
});

/** Contraseña de la cuenta de prueba (por defecto 1234; en producción hay que darla con CONTRASENA_DEMO). */
export const contrasenaDemo = () => process.env.CONTRASENA_DEMO || (enProduccion() ? aleatoria : '1234');

// ---- Sesiones ----

export const COOKIE = 'sesion';
const DURACION_MS = 7 * 24 * 3_600_000;
const huella = (token) => createHash('sha256').update(token).digest('hex');
const sesionNoValida = () => new ErrorApi(401, 'sesion_no_valida', 'Tu sesión ha caducado. Vuelve a entrar.');

// `Secure` en producción y siempre que la petición llegue por HTTPS (también detrás de un proxy, con trust proxy).
export const opcionesCookie = (req) => ({
  httpOnly: true, sameSite: 'lax', path: '/', secure: enProduccion() || Boolean(req?.secure), maxAge: DURACION_MS,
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

// F30: colores de marca que se pueden elegir.
export const COLORES = ['azul', 'granate', 'verde', 'mostaza', 'teja', 'pizarra'];

/** F31: zonas guardadas o, si no hay, una zona «Sala» con todas las mesas. */
export const zonasEfectivas = (restaurante) =>
  (restaurante.zonas ? JSON.parse(restaurante.zonas) : [{ nombre: 'Sala', desde: 1, hasta: restaurante.mesas }]);

/** Objeto Cuenta (plan 7.3 y 13.3). */
export function leerCuenta(duenoId) {
  const fila = db.prepare(
    `SELECT d.email, r.id, r.nombre, r.mesas, r.color, r.lema, r.zonas, r.auto_abrir, r.logo_version,
       EXISTS (SELECT 1 FROM puestos p WHERE p.restaurante_id = r.id AND p.tipo = 'cocina' AND p.clave_hash IS NOT NULL) AS cocina_con_codigo
     FROM duenos d JOIN restaurantes r ON r.id = d.restaurante_id WHERE d.id = ?`,
  ).get(duenoId);
  return {
    email: fila.email,
    // Solo en desarrollo/demo y para el restaurante de prueba: Ajustes enseña entonces «Reiniciar demo».
    demo_reinicio: reinicioDemoDisponible() && fila.id === DEMO,
    // true si el servidor tiene proveedor de correo (CORREO_API_KEY + CORREO_REMITENTE): el panel enseña «Enviar ahora».
    correo_envio: correoConfigurado(),
    restaurante: {
      id: fila.id, nombre: fila.nombre, mesas: fila.mesas,
      // Etapa 9: true si algún puesto de cocina tiene código.
      clave_cocina_creada: fila.cocina_con_codigo === 1,
      color: fila.color, lema: fila.lema, zonas: zonasEfectivas(fila),
      // Etapa 10 (plan 18): el primer escaneo del QR abre la mesa.
      auto_abrir: fila.auto_abrir === 1,
      // Logo del lugar: URL versionada o null si no tiene.
      logo: fila.logo_version ? `/api/r/${fila.id}/logo?v=${fila.logo_version}` : null,
    },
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
// Plan 17.4: sin puesto de barra; la barra se lleva desde el TPV.
export const PUESTOS_INICIALES = [['tpv', 'TPV 1'], ['cocina', 'Cocina']];

/** Crea dueño, restaurante y sus 4 categorías. Devuelve { cuenta, token }. */
export function registrar(cuerpo, ahora = new Date()) {
  const { email, password } = validarCredenciales(cuerpo);
  const nombre = validarNombreRestaurante(cuerpo.restaurante);
  const mesas = validarMesas(cuerpo.mesas);
  const yaRegistrado = () => new ErrorApi(409, 'email_ya_registrado', 'Ya hay una cuenta con ese email.');
  if (db.prepare('SELECT 1 FROM duenos WHERE email = ?').get(email)) throw yaRegistrado();
  // Dos registros a la vez con el mismo email: el UNIQUE lo para; se responde 409 y no 500.
  const conEmailUnico = (fn) => {
    try {
      return enTransaccion(fn);
    } catch (error) {
      if (/UNIQUE constraint failed: duenos\.email/.test(String(error?.message))) throw yaRegistrado();
      throw error;
    }
  };
  return conEmailUnico(() => {
    const id = nuevoId();
    const creado = ahora.toISOString();
    db.prepare('INSERT INTO restaurantes (id, nombre, mesas, clave_cocina_hash, creado_en) VALUES (?, ?, ?, NULL, ?)')
      .run(id, nombre, mesas, creado);
    const { lastInsertRowid } = db
      .prepare('INSERT INTO duenos (email, password_hash, restaurante_id, creado_en) VALUES (?, ?, ?, ?)')
      .run(email, hashear(password), id, creado);
    const categoria = db.prepare('INSERT INTO categorias (restaurante_id, nombre, orden) VALUES (?, ?, ?)');
    CATEGORIAS_INICIALES.forEach((c, i) => categoria.run(id, c, i + 1));
    // Etapa 9: nace con «TPV 1», «Cocina» y «Barra», sin códigos (el dueño los pone en Ajustes).
    const puesto = db.prepare('INSERT INTO puestos (restaurante_id, tipo, nombre, clave_hash, creado_en) VALUES (?, ?, ?, NULL, ?)');
    for (const [tipo, nombrePuesto] of PUESTOS_INICIALES) puesto.run(id, tipo, nombrePuesto, creado);
    const duenoId = Number(lastInsertRowid);
    return { cuenta: leerCuenta(duenoId), token: crearSesion(duenoId, ahora) };
  });
}

// Hash de relleno: si el email no existe se calcula igual, para que la respuesta tarde lo mismo.
let relleno;

/** Comprueba email y contraseña. Devuelve { cuenta, token } o 401 credenciales_incorrectas. */
export async function entrar(cuerpo, ahora = new Date()) {
  const { email, password } = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const dueno = typeof email === 'string'
    ? db.prepare('SELECT id, password_hash FROM duenos WHERE email = ?').get(email.trim().toLowerCase())
    : undefined;
  relleno ??= hashear('relleno');
  const texto = typeof password === 'string' ? password.slice(0, 200) : '';
  const valida = await coincideAsync(texto, dueno?.password_hash ?? relleno);
  if (!dueno || !valida) throw new ErrorApi(401, 'credenciales_incorrectas', 'El email o la contraseña no son correctos.');
  return { cuenta: leerCuenta(dueno.id), token: crearSesion(dueno.id, ahora) };
}
