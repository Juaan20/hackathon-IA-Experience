// Etapa 5: restaurante de la ruta, carta pública y editor de carta del dueño (plan 7.1 y 7.3).
import { ALERGENOS, CODIGOS } from './alergenos.js';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from './app.js';
import { COLORES, validarMesas, validarNombreRestaurante } from './cuenta.js';
import { db, DEMO, enTransaccion, leerPlatos } from './db.js';
import { menuPublico } from './menuDia.js';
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
  agotado: p.agotado,
  vegano: p.vegano,
  vegetariano: p.vegetariano,
});
const platoDelDueno = (p) => ({ ...platoPublico(p), coste_centimos: p.coste_centimos });

const leerCategorias = (rid) =>
  db.prepare('SELECT id, nombre, orden, destino FROM categorias WHERE restaurante_id = ? ORDER BY orden, id').all(rid);

/** Carta pública: solo las categorías con algún plato. Nunca lleva el plato oculto del menú. */
export function leerCarta(restaurante) {
  const platos = leerPlatos(restaurante.id).map(platoPublico);
  return {
    restaurante_id: restaurante.id,
    restaurante: restaurante.nombre,
    mesas: restaurante.mesas,
    marca: {
      color: restaurante.color,
      lema: restaurante.lema,
      logo: restaurante.logo_version ? `/api/r/${restaurante.id}/logo?v=${restaurante.logo_version}` : null,
    },
    menu_dia: menuPublico(restaurante.id),
    alergenos: ALERGENOS,
    categorias: leerCategorias(restaurante.id).filter((c) => platos.some((p) => p.categoria_id === c.id)),
    platos,
  };
}

/** Carta del editor: todas las categorías y los platos con coste. */
export function leerCartaDueno(restaurante) {
  return { ...leerCarta(restaurante), categorias: leerCategorias(restaurante.id), platos: leerPlatos(restaurante.id).map(platoDelDueno) };
}

// ---- Restaurante y zonas (la contraseña de cocina está en puestos.js desde la etapa 9) ----

export function actualizarRestaurante(rid, cuerpo) {
  const { nombre, mesas, color, lema, auto_abrir } = cuerpoObjeto(cuerpo);
  const actual = leerRestaurante(rid);
  if (color !== undefined && !COLORES.includes(color)) throw datosNoValidos(`El color debe ser uno de: ${COLORES.join(', ')}.`);
  if (lema !== undefined && (typeof lema !== 'string' || lema.trim().length > 80)) throw datosNoValidos('El lema admite hasta 80 caracteres.');
  // Etapa 10 (plan 18): «Abrir la mesa al escanear el QR».
  if (auto_abrir !== undefined && typeof auto_abrir !== 'boolean') throw datosNoValidos('«auto_abrir» debe ser true o false.');
  db.prepare('UPDATE restaurantes SET nombre = ?, mesas = ?, color = ?, lema = ?, auto_abrir = ? WHERE id = ?').run(
    validarNombreRestaurante(nombre), validarMesas(mesas), color ?? actual.color, lema === undefined ? actual.lema : lema.trim(),
    auto_abrir === undefined ? actual.auto_abrir : Number(auto_abrir), rid,
  );
}

/** F31: 1-10 zonas con nombre de 1 a 30 caracteres y rangos dentro de 1..mesas, sin solaparse. */
export function guardarZonas(rid, cuerpo) {
  const { zonas } = cuerpoObjeto(cuerpo);
  const { mesas } = leerRestaurante(rid);
  if (!Array.isArray(zonas) || zonas.length < 1 || zonas.length > 10) throw datosNoValidos('Indica de 1 a 10 zonas.');
  const limpias = zonas.map((z) => {
    const { nombre, desde, hasta } = cuerpoObjeto(z);
    if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 30) {
      throw datosNoValidos('El nombre de cada zona admite de 1 a 30 caracteres.');
    }
    if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde < 1 || hasta < desde || hasta > mesas) {
      throw datosNoValidos(`Las mesas de «${nombre.trim()}» deben ir de 1 a ${mesas}, con «desde» no mayor que «hasta».`);
    }
    return { nombre: nombre.trim(), desde, hasta };
  });
  const ordenadas = [...limpias].sort((a, b) => a.desde - b.desde);
  for (let i = 1; i < ordenadas.length; i++) {
    if (ordenadas[i].desde <= ordenadas[i - 1].hasta) {
      throw datosNoValidos(`Las zonas «${ordenadas[i - 1].nombre}» y «${ordenadas[i].nombre}» comparten mesas.`);
    }
  }
  db.prepare('UPDATE restaurantes SET zonas = ? WHERE id = ?').run(JSON.stringify(limpias), rid);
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
  db.prepare('SELECT id, nombre, orden, destino FROM categorias WHERE restaurante_id = ? AND id = ?').get(rid, id);

// F32: a dónde van las líneas de la categoría. Sin destino, el que ya tenga (o cocina si es nueva).
const DESTINOS = ['cocina', 'barra'];
function destinoCategoria(cuerpo, actual = 'cocina') {
  const { destino } = cuerpo;
  if (destino === undefined) return actual;
  if (!DESTINOS.includes(destino)) throw datosNoValidos('El destino debe ser «cocina» o «barra».');
  return destino;
}

export function crearCategoria(rid, cuerpo) {
  const nombre = nombreCategoria(rid, cuerpo);
  const destino = destinoCategoria(cuerpo);
  const { orden } = db.prepare('SELECT COALESCE(MAX(orden), 0) + 1 AS orden FROM categorias WHERE restaurante_id = ?').get(rid);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO categorias (restaurante_id, nombre, orden, destino) VALUES (?, ?, ?, ?)').run(rid, nombre, orden, destino);
  return categoriaDe(rid, Number(lastInsertRowid));
}

export function renombrarCategoria(rid, id, cuerpo) {
  const actual = categoriaDe(rid, id);
  if (!actual) throw noExisteCategoria();
  const nombre = nombreCategoria(rid, cuerpo, id);
  db.prepare('UPDATE categorias SET nombre = ?, destino = ? WHERE id = ?').run(nombre, destinoCategoria(cuerpo, actual.destino), id);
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
  const {
    nombre, categoria_id, precio_centimos, coste_centimos = null, descripcion = '', ingredientes, trazas, ficha_revisada,
    vegano = false, vegetariano = false,
  } = cuerpoObjeto(cuerpo);
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.length > 60) throw datosNoValidos('El nombre admite de 1 a 60 caracteres.');
  if (!Number.isInteger(categoria_id)) throw datosNoValidos('La categoría no es válida.');
  if (typeof descripcion !== 'string' || descripcion.length > 200) throw datosNoValidos('La descripción admite 200 caracteres.');
  if (typeof ficha_revisada !== 'boolean') throw datosNoValidos('Indica si la ficha está revisada.');
  if (typeof vegano !== 'boolean' || typeof vegetariano !== 'boolean') throw datosNoValidos('Los avisos de dieta deben ser true o false.');
  const esVegano = vegano;
  const esVegetariano = esVegano || vegetariano; // vegano implica vegetariano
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
    vegano: Number(esVegano),
    vegetariano: Number(esVegetariano),
  };
}

// El plato oculto del menú no existe para el editor.
const platoDe = (rid, id) => leerPlatos(rid).find((p) => p.id === id);

/** F29: marca o quita «Agotado». */
export function marcarAgotado(rid, id, cuerpo) {
  const { agotado } = cuerpoObjeto(cuerpo);
  if (!platoDe(rid, id)) throw noExistePlato();
  if (typeof agotado !== 'boolean') throw datosNoValidos('Indica si el plato está agotado.');
  db.prepare('UPDATE platos SET agotado = ? WHERE id = ?').run(Number(agotado), id);
  return platoDelDueno(platoDe(rid, id));
}

/** Crea (id null) o sustituye un plato con todos sus ingredientes. Los platos del editor solo tienen su nombre como alias. */
export function guardarPlato(rid, cuerpo, id = null) {
  if (id !== null && !platoDe(rid, id)) throw noExistePlato();
  const p = validarPlato(rid, cuerpo);
  const datos = [
    p.categoria_id, p.nombre, JSON.stringify([p.nombre.toLowerCase()]), p.descripcion, p.precio, p.coste, JSON.stringify(p.trazas),
    p.revisada, p.vegano, p.vegetariano,
  ];
  const guardado = enTransaccion(() => {
    let platoId = id;
    if (platoId === null) {
      platoId = Number(db.prepare(
        `INSERT INTO platos (restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas, ficha_revisada, vegano, vegetariano)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(rid, ...datos).lastInsertRowid);
    } else {
      db.prepare(
        `UPDATE platos SET categoria_id = ?, nombre = ?, alias = ?, descripcion = ?, precio_centimos = ?, coste_centimos = ?, trazas = ?, ficha_revisada = ?,
           vegano = ?, vegetariano = ? WHERE id = ?`,
      ).run(...datos, platoId);
      db.prepare('DELETE FROM ingredientes WHERE plato_id = ?').run(platoId);
    }
    const ingrediente = db.prepare('INSERT INTO ingredientes (plato_id, nombre, alergenos) VALUES (?, ?, ?)');
    for (const i of p.ingredientes) ingrediente.run(platoId, i.nombre, JSON.stringify(i.alergenos));
    return platoId;
  });
  return platoDelDueno(platoDe(rid, guardado));
}
