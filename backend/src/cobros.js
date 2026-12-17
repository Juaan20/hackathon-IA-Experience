// F25: cuenta de la mesa y cobro ligero. No es un TPV: ni facturas, ni cierres de caja, ni datáfono.
// La cuenta de una mesa son sus pedidos de HOY (fecha de Madrid) que cuentan como venta y aún no se han cobrado.
import { ErrorApi, cuerpoObjeto, datosNoValidos } from './app.js';
import { db, enTransaccion } from './db.js';
import { fechaMadrid } from './pedidos.js';
import { cerrarSesionesDeMesa } from './sesionesMesa.js';

const ESTADOS_VENTA = "('recibido', 'preparando', 'listo', 'servido')";
const METODOS = ['efectivo', 'tarjeta'];

// Los precios llevan el 10 % de IVA, como en el panel.
export const baseDe = (total) => Math.round(total / 1.10);

export function comprobarMesa(restaurante, mesa) {
  if (!Number.isInteger(mesa) || mesa < 1 || mesa > restaurante.mesas) {
    throw new ErrorApi(404, 'mesa_no_existe', 'Esta mesa no existe.');
  }
}

// `desde` (opcional): solo los enviados a partir de ese instante (la apertura de la sesión de mesa del cliente).
export const pedidosAbiertos = (restauranteId, mesa, fecha, desde = '') => db.prepare(
  `SELECT numero, estado, estado_barra, enviado_en FROM pedidos
   WHERE restaurante_id = ? AND mesa = ? AND fecha = ? AND estado IN ${ESTADOS_VENTA} AND cobro_id IS NULL AND COALESCE(enviado_en, '') >= ?
   ORDER BY enviado_en, numero`,
).all(restauranteId, mesa, fecha, desde);

// F33: la línea «Menú del día» lleva el precio del menú y sus platos van a 0 €, en líneas aparte.
export function montarCuenta(mesa, pedidos) {
  const lineas = new Map();
  const deUnPedido = db.prepare(
    `SELECT l.plato_id, p.nombre, l.cantidad, l.precio_centimos, l.menu_dia FROM lineas l JOIN platos p ON p.id = l.plato_id
     WHERE l.pedido_numero = ? ORDER BY l.id`,
  );
  for (const { numero } of pedidos) {
    for (const l of deUnPedido.all(numero)) {
      const clave = `${l.plato_id}|${l.precio_centimos}|${l.menu_dia}`;
      const linea = lineas.get(clave)
        ?? { plato_id: l.plato_id, nombre: l.nombre, cantidad: 0, precio_centimos: l.precio_centimos, menu_dia: l.menu_dia === 1 };
      linea.cantidad += l.cantidad;
      lineas.set(clave, linea);
    }
  }
  const lista = [...lineas.values()].map((l) => ({ ...l, importe_centimos: l.cantidad * l.precio_centimos }));
  const total = lista.reduce((suma, l) => suma + l.importe_centimos, 0);
  const base = baseDe(total);
  return {
    mesa,
    rondas: pedidos.length,
    sin_servir: pedidos.filter((p) => p.estado !== 'servido').length,
    lineas: lista,
    base_centimos: base,
    iva_centimos: total - base,
    total_centimos: total,
  };
}

/** Cuenta abierta de hoy de una mesa. Puede estar vacía. */
export function leerCuenta(restaurante, mesa, ahora = new Date()) {
  comprobarMesa(restaurante, mesa);
  return montarCuenta(mesa, pedidosAbiertos(restaurante.id, mesa, fechaMadrid(ahora)));
}

/** Resumen de las mesas con cuenta abierta hoy, por número de mesa. */
export function leerCuentas(restaurante, ahora = new Date()) {
  const fecha = fechaMadrid(ahora);
  const mesas = db.prepare(
    `SELECT DISTINCT mesa FROM pedidos
     WHERE restaurante_id = ? AND fecha = ? AND estado IN ${ESTADOS_VENTA} AND cobro_id IS NULL ORDER BY mesa`,
  ).all(restaurante.id, fecha);
  return mesas.map(({ mesa }) => {
    const { total_centimos, rondas, sin_servir } = montarCuenta(mesa, pedidosAbiertos(restaurante.id, mesa, fecha));
    return { mesa, total_centimos, rondas, sin_servir };
  });
}

/**
 * Cobra la cuenta abierta de la mesa. Devuelve el Cobro (los datos del ticket).
 * Etapa 9: `puesto` es el TPV que cobra ({id, nombre}); null si cobra el jefe.
 */
export function cobrar(restaurante, mesa, cuerpo, ahora = new Date(), puesto = null) {
  const { metodo } = cuerpoObjeto(cuerpo);
  if (!METODOS.includes(metodo)) throw datosNoValidos('El método de pago debe ser «efectivo» o «tarjeta».');
  comprobarMesa(restaurante, mesa);
  return enTransaccion(() => {
    const fecha = fechaMadrid(ahora);
    const pedidos = pedidosAbiertos(restaurante.id, mesa, fecha);
    if (!pedidos.length) throw new ErrorApi(409, 'cuenta_vacia', 'Esta mesa no tiene nada pendiente de cobro.');
    const cuenta = montarCuenta(mesa, pedidos);
    const cobrado_en = ahora.toISOString();
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO cobros (restaurante_id, mesa, metodo, total_centimos, cobrado_en, fecha, puesto_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(restaurante.id, mesa, metodo, cuenta.total_centimos, cobrado_en, fecha, puesto?.id ?? null);
    const marcar = db.prepare('UPDATE pedidos SET cobro_id = ? WHERE numero = ?');
    for (const { numero } of pedidos) marcar.run(lastInsertRowid, numero);
    // F34: pedir la cuenta queda atendido al cobrar.
    db.prepare("UPDATE llamadas SET atendida_en = ? WHERE restaurante_id = ? AND mesa = ? AND tipo = 'cuenta' AND atendida_en IS NULL")
      .run(cobrado_en, restaurante.id, mesa);
    // Etapa 10 (plan 18): cobrar cierra la mesa; los móviles tendrán que volver a escanear el QR.
    cerrarSesionesDeMesa(restaurante.id, mesa, ahora);
    return { id: Number(lastInsertRowid), metodo, cobrado_en, ...cuenta, puesto: puesto ? { id: puesto.id, nombre: puesto.nombre } : null };
  });
}

/** Cifras de caja de hoy para el panel, con IVA. */
export function resumenCobros(restauranteId, ahora = new Date()) {
  const fecha = fechaMadrid(ahora);
  const { cobrado } = db.prepare('SELECT COALESCE(SUM(total_centimos), 0) AS cobrado FROM cobros WHERE restaurante_id = ? AND fecha = ?')
    .get(restauranteId, fecha);
  const { pendiente, mesas } = db.prepare(
    `SELECT COALESCE(SUM(l.cantidad * l.precio_centimos), 0) AS pendiente, COUNT(DISTINCT pe.mesa) AS mesas
     FROM pedidos pe JOIN lineas l ON l.pedido_numero = pe.numero
     WHERE pe.restaurante_id = ? AND pe.fecha = ? AND pe.estado IN ${ESTADOS_VENTA} AND pe.cobro_id IS NULL`,
  ).get(restauranteId, fecha);
  return { cobrado_centimos: cobrado, pendiente_centimos: pendiente, mesas_abiertas: mesas };
}
