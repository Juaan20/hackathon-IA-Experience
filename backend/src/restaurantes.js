// Etapa 5: restaurante de la ruta, carta pública y editor de carta del dueño (plan 7.1 y 7.3).
import { ALERGENOS, CODIGOS } from './alergenos.js';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from './app.js';
import { hashear, validarMesas, validarNombreRestaurante } from './cuenta.js';
import { db, DEMO, enTransaccion, leerPlatos } from './db.js';
import { imagenDe } from './seed.js';

export function leerRestaurante(id) {
  const fila = db.prepare('SELECT * FROM restaurantes WHERE id = ?').get(id);
  if (!fila) throw new ErrorApi(404, 'restaurante_no_existe', 'Este restaurante no existe.');
  return fila;
}

// Middleware: /api/r/:rid usa el de la ruta; el resto de /api, el de la demo (decisión 14).
export function cargarRestaurante(req, res, next) {
  req.restaurante = leerRestaurante(req.params.rid);
  next();
}
export function restauranteDemo(req, res, next) {
  req.restaurante ??= leerRestaurante(DEMO);
  next();
}

const noExistePlato = () => new ErrorApi(404, 'plato_no_existe', 'Ese plato no está en la carta.');
const noExisteCategoria = () => new ErrorApi(404, 'categoria_no_existe', 'Esa categoría no existe.');

/** Plato tal como sale en la carta pública: sin coste. */
export const platoPublico = (p) => ({
  id: p.id,
  nombre: p.nombre,
  categoria_id: p.categoria_id,
  imagen: imagenDe(p),
  descripcion: p.descripcion,
  precio_centimos: p.precio_centimos,
  ficha_revisada: p.ficha_revisada,
  ingredientes: p.ingredientes,
  alergenos: CODIGOS.filter((c) => p.ingredientes.some((i) => i.alergenos.includes(c))),
  trazas: p.trazas,
});
const platoDelDueno = (p) => ({ ...platoPublico(p), coste_centimos: p.coste_centimos });

const leerCategorias = (rid) =>
  db.prepare('SELECT id, nombre, orden FROM categorias WHERE restaurante_id = ? ORDER BY orden, id').all(rid);

/** Carta pública: solo las categorías con algún plato. */
export function leerCarta(restaurante) {
  const platos = leerPlatos(restaurante.id).map(platoPublico);
  return {
    restaurante_id: restaurante.id,
    restaurante: restaurante.nombre,
    mesas: restaurante.mesas,
    alergenos: ALERGENOS,
    categorias: leerCategorias(restaurante.id).filter((c) => platos.some((p) => p.categoria_id === c.id)),
    platos,
  };
}

/** Carta del editor: todas las categorías y los platos con coste. */
export function leerCartaDueno(restaurante) {
  return { ...leerCarta(restaurante), categorias: leerCategorias(restaurante.id), platos: leerPlatos(restaurante.id).map(platoDelDueno) };
}

// ---- Restaurante y clave de cocina ----

export function actualizarRestaurante(rid, cuerpo) {
  const { nombre, mesas } = cuerpoObjeto(cuerpo);
  db.prepare('UPDATE restaurantes SET nombre = ?, mesas = ? WHERE id = ?').run(validarNombreRestaurante(nombre), validarMesas(mesas), rid);
}

/** Cuenta de cocina del restaurante: usuario (3-40, se guarda en minúsculas) y contraseña (4-100). Sustituye a la anterior. */
export function guardarClaveCocina(rid, cuerpo) {
  const { usuario, clave } = cuerpoObjeto(cuerpo);
  if (typeof usuario !== 'string' || usuario.trim().length < 3 || usuario.length > 40) {
    throw datosNoValidos('El usuario de cocina debe tener de 3 a 40 caracteres.');
  }
  if (typeof clave !== 'string' || clave.length < 4 || clave.length > 100) {
    throw datosNoValidos('La contraseña de cocina debe tener de 4 a 100 caracteres.');
  }
  db.prepare('UPDATE restaurantes SET cocina_usuario = ?, clave_cocina_hash = ? WHERE id = ?')
    .run(usuario.trim().toLowerCase(), hashear(clave), rid);
}

// ---- Categorías ----

function nombreCategoria(rid, cuerpo, excepto = null) {
  const { nombre } = cuerpoObjeto(cuerpo);
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.length > 40) {
    throw datosNoValidos('El nombre de la categoría admite de 1 a 40 caracteres.');
  }
  const limpio = nombre.trim();
  const repetida = db
    .prepare('SELECT 1 FROM categorias WHERE restaurante_id = ? AND lower(nombre) = lower(?) AND id IS NOT ?')
    .get(rid, limpio, excepto);
  if (repetida) throw new ErrorApi(409, 'categoria_repetida', 'Ya hay una categoría con ese nombre.');
  return limpio;
}

const categoriaDe = (rid, id) =>
  db.prepare('SELECT id, nombre, orden FROM categorias WHERE restaurante_id = ? AND id = ?').get(rid, id);

export function crearCategoria(rid, cuerpo) {
  const nombre = nombreCategoria(rid, cuerpo);
  const { orden } = db.prepare('SELECT COALESCE(MAX(orden), 0) + 1 AS orden FROM categorias WHERE restaurante_id = ?').get(rid);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO categorias (restaurante_id, nombre, orden) VALUES (?, ?, ?)').run(rid, nombre, orden);
  return categoriaDe(rid, Number(lastInsertRowid));
}

export function renombrarCategoria(rid, id, cuerpo) {
  if (!categoriaDe(rid, id)) throw noExisteCategoria();
  db.prepare('UPDATE categorias SET nombre = ? WHERE id = ?').run(nombreCategoria(rid, cuerpo, id), id);
  return categoriaDe(rid, id);
}

// ---- Platos ----

const listaDeCodigos = (valor, mensaje) => {
  if (!Array.isArray(valor) || !valor.every((c) => CODIGOS.includes(c)) || new Set(valor).size !== valor.length) {
    throw datosNoValidos(mensaje);
  }
  return CODIGOS.filter((c) => valor.includes(c));
};
const centimos = (valor, mensaje) => {
  if (!Number.isInteger(valor) || valor < 0 || valor > 100_000) throw datosNoValidos(mensaje);
  return valor;
};

function validarPlato(rid, cuerpo) {
  const { nombre, categoria_id, precio_centimos, coste_centimos = null, descripcion = '', ingredientes, trazas, ficha_revisada } =
    cuerpoObjeto(cuerpo);
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.length > 60) throw datosNoValidos('El nombre admite de 1 a 60 caracteres.');
  if (!Number.isInteger(categoria_id)) throw datosNoValidos('La categoría no es válida.');
  if (typeof descripcion !== 'string' || descripcion.length > 200) throw datosNoValidos('La descripción admite 200 caracteres.');
  if (typeof ficha_revisada !== 'boolean') throw datosNoValidos('Indica si la ficha está revisada.');
  if (!Array.isArray(ingredientes) || ingredientes.length > 30) throw datosNoValidos('El plato admite de 0 a 30 ingredientes.');
  const limpios = ingredientes.map((i) => {
    const { nombre: n, alergenos } = cuerpoObjeto(i);
    if (typeof n !== 'string' || !n.trim() || n.length > 60) throw datosNoValidos('Cada ingrediente admite de 1 a 60 caracteres.');
    return { nombre: n.trim(), alergenos: listaDeCodigos(alergenos, 'Los alérgenos deben ser de los 14, sin repetir.') };
  });
  if (!categoriaDe(rid, categoria_id)) throw noExisteCategoria();
  return {
    nombre: nombre.trim(),
    categoria_id,
    precio: centimos(precio_centimos, 'El precio no es válido.'),
    coste: coste_centimos === null ? null : centimos(coste_centimos, 'El coste no es válido.'),
    descripcion: descripcion.trim(),
    ingredientes: limpios,
    trazas: listaDeCodigos(trazas, 'Las trazas deben ser de los 14, sin repetir.'),
    revisada: Number(ficha_revisada),
  };
}

const platoDe = (rid, id) => leerPlatos(rid).find((p) => p.id === id);

/** Crea (id null) o sustituye un plato con todos sus ingredientes. Los platos del editor solo tienen su nombre como alias. */
export function guardarPlato(rid, cuerpo, id = null) {
  if (id !== null && !platoDe(rid, id)) throw noExistePlato();
  const p = validarPlato(rid, cuerpo);
  const datos = [p.categoria_id, p.nombre, JSON.stringify([p.nombre.toLowerCase()]), p.descripcion, p.precio, p.coste, JSON.stringify(p.trazas), p.revisada];
  const guardado = enTransaccion(() => {
    let platoId = id;
    if (platoId === null) {
      platoId = Number(db.prepare(
        `INSERT INTO platos (restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas, ficha_revisada)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(rid, ...datos).lastInsertRowid);
    } else {
      db.prepare(
        `UPDATE platos SET categoria_id = ?, nombre = ?, alias = ?, descripcion = ?, precio_centimos = ?, coste_centimos = ?, trazas = ?, ficha_revisada = ?
         WHERE id = ?`,
      ).run(...datos, platoId);
      db.prepare('DELETE FROM ingredientes WHERE plato_id = ?').run(platoId);
    }
    const ingrediente = db.prepare('INSERT INTO ingredientes (plato_id, nombre, alergenos) VALUES (?, ?, ?)');
    for (const i of p.ingredientes) ingrediente.run(platoId, i.nombre, JSON.stringify(i.alergenos));
    return platoId;
  });
  return platoDelDueno(platoDe(rid, guardado));
}
