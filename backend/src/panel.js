// 6.6 y 7.3: consulta de rentabilidad compartida, panel, previsión y chatbot.
import { datosNoValidos } from './app.js';
import { resumenCobros } from './cobros.js';
import { db, DEMO } from './db.js';
import { fechaMadrid } from './pedidos.js';
import { leerAhora } from './sala.js';

const ORDENES = ['margen_total', 'margen_unidad', 'unidades'];
const ESTADOS_VENTA = "('recibido', 'preparando', 'listo', 'servido')";

const sumarDias = (fecha, dias) => {
  const dia = new Date(`${fecha}T00:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
};

// 28 días con hoy incluido, en fechas de Madrid.
export function rangoRentabilidad(ahora = new Date()) {
  const hasta = fechaMadrid(ahora);
  return { desde: sumarDias(hasta, -27), hasta };
}

const sinIva = (centimos) => Math.round(centimos / 1.10);
// Sin coste (decisión 15) no hay margen: la línea cuenta en ventas y unidades, no en margen.
const margenDe = (l) => (l.coste_centimos === null ? null : (sinIva(l.precio_centimos) - l.coste_centimos) * l.cantidad);

export function consultarRentabilidad({ dia_semana = null, orden = 'margen_total', ahora = new Date(), restauranteId = DEMO } = {}) {
  if (!ORDENES.includes(orden)) throw datosNoValidos('Ese orden no es válido.');
  if (dia_semana !== null && (!Number.isInteger(dia_semana) || dia_semana < 0 || dia_semana > 6)) {
    throw datosNoValidos('Ese día de la semana no es válido.');
  }

  const { desde, hasta } = rangoRentabilidad(ahora);
  const filas = db.prepare(
    `SELECT l.plato_id, p.nombre, l.cantidad, l.precio_centimos, l.coste_centimos, pe.fecha
     FROM lineas l
     JOIN pedidos pe ON pe.numero = l.pedido_numero
     JOIN platos p ON p.id = l.plato_id
     WHERE pe.restaurante_id = ? AND pe.estado IN ${ESTADOS_VENTA} AND pe.fecha BETWEEN ? AND ?`,
  ).all(restauranteId, desde, hasta);

  const porPlato = new Map();
  for (const fila of filas) {
    if (dia_semana !== null && new Date(`${fila.fecha}T00:00:00Z`).getUTCDay() !== dia_semana) continue;
    const actual = porPlato.get(fila.plato_id) ?? {
      plato_id: fila.plato_id,
      nombre: fila.nombre,
      unidades: 0,
      ventas_centimos: 0,
      margen_total_centimos: 0,
    };
    actual.unidades += fila.cantidad;
    actual.ventas_centimos += sinIva(fila.precio_centimos) * fila.cantidad;
    const margen = margenDe(fila);
    actual.margen_total_centimos = margen === null || actual.margen_total_centimos === null ? null : actual.margen_total_centimos + margen;
    porPlato.set(fila.plato_id, actual);
  }

  const campo = { margen_total: 'margen_total_centimos', margen_unidad: 'margen_unidad_centimos', unidades: 'unidades' }[orden];
  const platos = [...porPlato.values()]
    .map((p) => ({ ...p, margen_unidad_centimos: p.margen_total_centimos === null ? null : Math.round(p.margen_total_centimos / p.unidades) }))
    // Los platos sin margen van al final.
    .sort((a, b) => (a[campo] === null) - (b[campo] === null) || b[campo] - a[campo] || a.plato_id - b.plato_id);

  return { desde, hasta, dia_semana, orden, platos };
}

export function leerHoy(ahora = new Date(), restauranteId = DEMO) {
  const fecha = fechaMadrid(ahora);
  const pedidos = db.prepare(
    `SELECT * FROM pedidos
     WHERE restaurante_id = ? AND fecha = ? AND estado IN ${ESTADOS_VENTA}
     ORDER BY enviado_en DESC, numero DESC`,
  ).all(restauranteId, fecha);

  const lineasDe = db.prepare(
    `SELECT l.plato_id, l.cantidad, l.precio_centimos, l.coste_centimos, p.nombre
     FROM lineas l JOIN platos p ON p.id = l.plato_id
     WHERE l.pedido_numero = ? ORDER BY l.id`,
  );
  const margenDeLineas = (lineas) => lineas.reduce((suma, l) => suma + (margenDe(l) ?? 0), 0);

  let ventas = 0;
  let margen = 0;
  for (const pedido of pedidos) {
    for (const linea of lineasDe.all(pedido.numero)) {
      ventas += sinIva(linea.precio_centimos) * linea.cantidad;
      margen += margenDe(linea) ?? 0;
    }
  }

  const ultimas = pedidos.slice(0, 5).map((pedido) => {
    const lineas = lineasDe.all(pedido.numero);
    return {
      numero: pedido.numero,
      mesa: pedido.mesa,
      enviado_en: pedido.enviado_en,
      resumen: lineas.map((l) => `${l.nombre}${l.cantidad > 1 ? ` x${l.cantidad}` : ''}`).join(', '),
      margen_centimos: margenDeLineas(lineas),
    };
  });

  return {
    fecha, pedidos: pedidos.length, ventas_centimos: ventas, margen_centimos: margen,
    cobros: resumenCobros(restauranteId, ahora), ahora: leerAhora(restauranteId, ahora), ultimas,
  };
}

// Panel visual: ventas y margen de cada uno de los 28 días y por categoría, sin filtros.
export function leerTendencia(ahora = new Date(), restauranteId = DEMO) {
  const { desde, hasta } = rangoRentabilidad(ahora);
  const filas = db.prepare(
    `SELECT pe.numero, pe.fecha, l.cantidad, l.precio_centimos, l.coste_centimos, c.id AS categoria_id, c.nombre AS categoria
     FROM lineas l
     JOIN pedidos pe ON pe.numero = l.pedido_numero
     JOIN platos p ON p.id = l.plato_id
     JOIN categorias c ON c.id = p.categoria_id
     WHERE pe.restaurante_id = ? AND pe.estado IN ${ESTADOS_VENTA} AND pe.fecha BETWEEN ? AND ?`,
  ).all(restauranteId, desde, hasta);

  const dias = new Map(Array.from({ length: 28 }, (_, i) => {
    const fecha = sumarDias(desde, i);
    return [fecha, { fecha, pedidos: new Set(), ventas_centimos: 0, margen_centimos: 0 }];
  }));
  const categorias = new Map();
  for (const fila of filas) {
    const ventas = sinIva(fila.precio_centimos) * fila.cantidad;
    const margen = margenDe(fila) ?? 0;
    const dia = dias.get(fila.fecha);
    dia.pedidos.add(fila.numero);
    dia.ventas_centimos += ventas;
    dia.margen_centimos += margen;
    const categoria = categorias.get(fila.categoria_id)
      ?? { categoria_id: fila.categoria_id, nombre: fila.categoria, ventas_centimos: 0, margen_centimos: 0 };
    categoria.ventas_centimos += ventas;
    categoria.margen_centimos += margen;
    categorias.set(fila.categoria_id, categoria);
  }

  return {
    dias: [...dias.values()].map((d) => ({ ...d, pedidos: d.pedidos.size })),
    categorias: [...categorias.values()].sort((a, b) => b.ventas_centimos - a.ventas_centimos || a.categoria_id - b.categoria_id),
  };
}

export function leerPanel({ dia_semana = null, orden = 'margen_total', ahora = new Date(), restauranteId = DEMO } = {}) {
  return {
    hoy: leerHoy(ahora, restauranteId),
    rentabilidad: consultarRentabilidad({ dia_semana, orden, ahora, restauranteId }),
    tendencia: leerTendencia(ahora, restauranteId),
    vendido_hoy: leerVendidoHoy(ahora, restauranteId),
  };
}

export function leerPrevision(fecha = null, ahora = new Date(), restauranteId = DEMO) {
  const hoy = fechaMadrid(ahora);
  const elegida = fecha ?? sumarDias(hoy, 1);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(elegida)) throw datosNoValidos('La fecha no es válida.');
  if (![0, 1, 2, 3, 4, 5, 6].some((dias) => sumarDias(hoy, dias) === elegida)) {
    throw datosNoValidos('La fecha debe estar entre hoy y dentro de 6 días.');
  }

  const dia_semana = new Date(`${elegida}T00:00:00Z`).getUTCDay();
  const fechas_usadas = [7, 14, 21, 28].map((dias) => sumarDias(elegida, -dias));
  const filas = db.prepare(
    `SELECT pe.fecha, l.plato_id, SUM(l.cantidad) AS unidades
     FROM lineas l JOIN pedidos pe ON pe.numero = l.pedido_numero
     WHERE pe.restaurante_id = ? AND pe.estado IN ${ESTADOS_VENTA} AND pe.fecha IN (?, ?, ?, ?)
     GROUP BY pe.fecha, l.plato_id`,
  ).all(restauranteId, ...fechas_usadas);
  const ventas = new Map(filas.map((f) => [`${f.fecha}|${f.plato_id}`, f.unidades]));
  // Reto 4: si el restaurante no tuvo pedidos esas fechas, un 0 es «sin datos», no «no se vende».
  const tiene_historia = db.prepare(
    `SELECT 1 FROM pedidos WHERE restaurante_id = ? AND estado IN ${ESTADOS_VENTA} AND fecha IN (?, ?, ?, ?) LIMIT 1`,
  ).get(restauranteId, ...fechas_usadas) !== undefined;

  const platos = db.prepare('SELECT id, nombre, agotado FROM platos WHERE restaurante_id = ? AND oculto = 0 ORDER BY id').all(restauranteId).map((plato) => {
    const unidades = fechas_usadas.map((f) => ventas.get(`${f}|${plato.id}`) ?? 0);
    const media = unidades.reduce((a, b) => a + b, 0) / 4;
    return {
      plato_id: plato.id, nombre: plato.nombre, unidades, media, preparar: Math.ceil(media),
      minimo: Math.min(...unidades), maximo: Math.max(...unidades), tiene_historia, agotado: plato.agotado === 1,
    };
  }).sort((a, b) => b.preparar - a.preparar || a.plato_id - b.plato_id);

  return { fecha: elegida, dia_semana, fechas_usadas, platos };
}

// Reto 4: lo vendido hoy por plato frente a la previsión de hoy. El aviso de «queda poco» lo decide el panel.
export function leerVendidoHoy(ahora = new Date(), restauranteId = DEMO) {
  const hoy = fechaMadrid(ahora);
  const vendidas = new Map(db.prepare(
    `SELECT l.plato_id, SUM(l.cantidad) AS unidades
     FROM lineas l JOIN pedidos pe ON pe.numero = l.pedido_numero
     WHERE pe.restaurante_id = ? AND pe.estado IN ${ESTADOS_VENTA} AND pe.fecha = ?
     GROUP BY l.plato_id`,
  ).all(restauranteId, hoy).map((f) => [f.plato_id, f.unidades]));
  return leerPrevision(hoy, ahora, restauranteId).platos
    .filter((p) => p.tiene_historia && p.preparar > 0)
    .map((p) => ({ plato_id: p.plato_id, nombre: p.nombre, agotado: p.agotado, prevision: p.preparar, vendidas: vendidas.get(p.plato_id) ?? 0 }));
}
