// F33: menú del día (plan 13). Se guarda como JSON en restaurantes.menu_dia y llega al pedido
// como la línea del plato oculto «Menú del día» seguida de sus platos a 0 €.
import { cuerpoObjeto, datosNoValidos } from './app.js';
import { db, enTransaccion } from './db.js';

export const NOMBRE_MENU = 'Menú del día';
const VACIO = { activo: false, precio_centimos: 1350, descripcion: '', primeros: [], segundos: [], postres: [] };
const LISTAS = ['primeros', 'segundos', 'postres'];

/** MenuDia guardado del restaurante; sin menú, el vacío (inactivo, 13,50 €, listas vacías). */
export function leerMenuDia(rid) {
  const fila = db.prepare('SELECT menu_dia FROM restaurantes WHERE id = ?').get(rid);
  return { ...structuredClone(VACIO), ...(fila?.menu_dia ? JSON.parse(fila.menu_dia) : {}) };
}

const idsVisibles = (rid) =>
  new Set(db.prepare('SELECT id FROM platos WHERE restaurante_id = ? AND oculto = 0').all(rid).map((p) => p.id));

/** Menú que ve el cliente: null si no está activo o le faltan primeros o segundos. */
export function menuPublico(rid) {
  const menu = leerMenuDia(rid);
  const visibles = idsVisibles(rid);
  const [primeros, segundos, postres] = LISTAS.map((l) => menu[l].filter((id) => visibles.has(id)));
  if (!menu.activo || !primeros.length || !segundos.length) return null;
  return { precio_centimos: menu.precio_centimos, descripcion: menu.descripcion, primeros, segundos, postres };
}

/** Plato oculto del menú del restaurante, o undefined. */
export const platoMenu = (rid) => db.prepare('SELECT * FROM platos WHERE restaurante_id = ? AND oculto = 1 ORDER BY id LIMIT 1').get(rid);

/** Crea el plato oculto (en la primera categoría) o le pone el precio del menú. No abre transacción. */
export function asegurarPlatoMenu(rid, precio) {
  const plato = platoMenu(rid);
  if (plato) {
    db.prepare('UPDATE platos SET precio_centimos = ? WHERE id = ?').run(precio, plato.id);
    return plato.id;
  }
  const categoria = db.prepare('SELECT id FROM categorias WHERE restaurante_id = ? ORDER BY orden, id LIMIT 1').get(rid);
  if (!categoria) throw datosNoValidos('Crea antes una categoría en la carta.');
  return Number(db.prepare(
    `INSERT INTO platos (restaurante_id, categoria_id, nombre, alias, descripcion, precio_centimos, coste_centimos, trazas, ficha_revisada, oculto)
     VALUES (?, ?, ?, ?, '', ?, NULL, '[]', 1, 1)`,
  ).run(rid, categoria.id, NOMBRE_MENU, JSON.stringify([NOMBRE_MENU.toLowerCase()]), precio).lastInsertRowid);
}

function validarMenu(rid, cuerpo) {
  const { activo, precio_centimos, descripcion = '' } = cuerpoObjeto(cuerpo);
  if (typeof activo !== 'boolean') throw datosNoValidos('Indica si el menú está activo.');
  if (!Number.isInteger(precio_centimos) || precio_centimos < 100 || precio_centimos > 10_000) {
    throw datosNoValidos('El precio del menú va de 1 € a 100 €.');
  }
  if (typeof descripcion !== 'string' || descripcion.length > 120) throw datosNoValidos('La descripción del menú admite 120 caracteres.');
  const visibles = idsVisibles(rid);
  const listas = {};
  for (const nombre of LISTAS) {
    const valor = cuerpo[nombre] ?? [];
    if (!Array.isArray(valor) || valor.length > 20 || new Set(valor).size !== valor.length
      || !valor.every((id) => Number.isInteger(id) && visibles.has(id))) {
      throw datosNoValidos(`La lista de ${nombre} debe tener platos de tu carta, sin repetir.`);
    }
    listas[nombre] = valor;
  }
  if (activo && (!listas.primeros.length || !listas.segundos.length)) {
    throw datosNoValidos('Para activar el menú elige al menos un primero y un segundo.');
  }
  return { activo, precio_centimos, descripcion: descripcion.trim(), ...listas };
}

/** Guarda el menú y deja el plato oculto con su precio. Devuelve el MenuDia. */
export function guardarMenuDia(rid, cuerpo) {
  const menu = validarMenu(rid, cuerpo);
  enTransaccion(() => {
    db.prepare('UPDATE restaurantes SET menu_dia = ? WHERE id = ?').run(JSON.stringify(menu), rid);
    asegurarPlatoMenu(rid, menu.precio_centimos);
  });
  return leerMenuDia(rid);
}
