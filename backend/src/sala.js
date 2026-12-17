// Etapa 6 (plan 13): plano de sala (F31), llamadas al camarero y pedido de la mesa (F34) y «Ahora mismo» del panel (F36).
import { ErrorApi, cuerpoObjeto, datosNoValidos } from './app.js';
import { comprobarMesa, montarCuenta, pedidosAbiertos } from './cobros.js';
import { zonasEfectivas } from './cuenta.js';
import { db } from './db.js';
import { fechaMadrid } from './pedidos.js';
import { sesionAbierta, sesionesDeSala } from './sesionesMesa.js';

const TIPOS = ['camarero', 'cuenta'];
const minutosDesde = (iso, ahora) => Math.max(0, Math.floor((ahora.getTime() - new Date(iso).getTime()) / 60_000));

const llamadasPendientes = (rid, mesa = null) => db.prepare(
  `SELECT id, mesa, tipo, creada_en FROM llamadas WHERE restaurante_id = ? AND atendida_en IS NULL AND (? IS NULL OR mesa = ?)
   ORDER BY creada_en, id`,
).all(rid, mesa, mesa);

function estadoDeMesa(pedidos, rondas) {
  if (pedidos.some((p) => p.estado === 'recibido' || p.estado === 'preparando' || p.estado_barra === 'recibido')) return 'esperando';
  if (pedidos.some((p) => p.estado === 'listo' || p.estado_barra === 'listo')) return 'para_servir';
  return rondas > 0 ? 'comiendo' : 'libre';
}

// Rondas de hoy que cocina o barra aún no han terminado, estén cobradas o no:
// una mesa que ha pagado por adelantado sigue esperando su comida.
const rondasEnCurso = (rid, mesa, fecha) => db.prepare(
  `SELECT numero, estado, estado_barra, enviado_en FROM pedidos
   WHERE restaurante_id = ? AND mesa = ? AND fecha = ? AND estado <> 'anulado'
     AND (estado IN ('recibido', 'preparando', 'listo') OR estado_barra IN ('recibido', 'listo'))
   ORDER BY enviado_en, numero`,
).all(rid, mesa, fecha);

function mesaSala(restaurante, mesa, fecha, ahora, llamadas, sesiones) {
  const pedidos = pedidosAbiertos(restaurante.id, mesa, fecha);
  const { total_centimos, rondas } = montarCuenta(mesa, pedidos);
  const enCurso = rondasEnCurso(restaurante.id, mesa, fecha);
  const esperando = enCurso.find((p) => p.estado === 'recibido' || p.estado === 'preparando');
  const primera = [pedidos[0]?.enviado_en, enCurso[0]?.enviado_en].filter(Boolean).sort()[0] ?? null;
  return {
    mesa,
    estado: estadoDeMesa(enCurso, rondas),
    total_centimos,
    rondas,
    desde: primera,
    espera_minutos: esperando ? minutosDesde(esperando.enviado_en, ahora) : null,
    llamadas: llamadas.filter((l) => l.mesa === mesa).map(({ id, tipo, creada_en }) => ({ id, tipo, creada_en })),
    // Etapa 10 (plan 18): la sesión abierta de la mesa ({abierta_en, abierta_por, moviles}) o null.
    sesion: sesiones.get(mesa) ?? null,
  };
}

/** Sala: las mesas por zonas, con su estado de hoy. Las que no caen en ninguna zona van a «Otras». */
export function leerSala(restaurante, ahora = new Date()) {
  const fecha = fechaMadrid(ahora);
  const llamadas = llamadasPendientes(restaurante.id);
  const sesiones = sesionesDeSala(restaurante.id, ahora);
  const mesas = Array.from({ length: restaurante.mesas }, (_, i) => mesaSala(restaurante, i + 1, fecha, ahora, llamadas, sesiones));
  const zonas = zonasEfectivas(restaurante);
  const dentro = (m, z) => m.mesa >= z.desde && m.mesa <= z.hasta;
  const lista = zonas.map((z) => ({ nombre: z.nombre, mesas: mesas.filter((m) => dentro(m, z)) }));
  const otras = mesas.filter((m) => !zonas.some((z) => dentro(m, z)));
  if (otras.length) lista.push({ nombre: 'Otras', mesas: otras });
  return { zonas: lista };
}

/**
 * Lo pedido por la mesa desde que se abrió su sesión actual (cuenta abierta), sin notas ni alergias, y sus
 * llamadas pendientes. No se enseña lo que dejó sin cobrar un grupo anterior el mismo día.
 */
export function leerPedidoMesa(restaurante, mesa, ahora = new Date()) {
  comprobarMesa(restaurante, mesa);
  const desde = sesionAbierta(restaurante.id, mesa, ahora)?.abierta_en;
  const cuenta = montarCuenta(mesa, pedidosAbiertos(restaurante.id, mesa, fechaMadrid(ahora), desde));
  return {
    mesa,
    rondas: cuenta.rondas,
    lineas: cuenta.lineas.map(({ nombre, cantidad, importe_centimos, menu_dia }) => ({ nombre, cantidad, importe_centimos, menu_dia })),
    total_centimos: cuenta.total_centimos,
    llamadas: llamadasPendientes(restaurante.id, mesa).map(({ tipo, creada_en }) => ({ tipo, creada_en })),
  };
}

/** Llamar al camarero o pedir la cuenta. Si ya hay una pendiente del mismo tipo, devuelve esa ({ nueva: false }). */
export function crearLlamada(restaurante, mesa, cuerpo, ahora = new Date()) {
  const { tipo } = cuerpoObjeto(cuerpo);
  if (!TIPOS.includes(tipo)) throw datosNoValidos('El tipo de llamada debe ser «camarero» o «cuenta».');
  comprobarMesa(restaurante, mesa);
  const pendiente = llamadasPendientes(restaurante.id, mesa).find((l) => l.tipo === tipo);
  if (pendiente) return { nueva: false, llamada: { id: pendiente.id, tipo, creada_en: pendiente.creada_en } };
  const creada_en = ahora.toISOString();
  const { lastInsertRowid } = db.prepare('INSERT INTO llamadas (restaurante_id, mesa, tipo, creada_en) VALUES (?, ?, ?, ?)')
    .run(restaurante.id, mesa, tipo, creada_en);
  return { nueva: true, llamada: { id: Number(lastInsertRowid), tipo, creada_en } };
}

/** Marca la llamada como atendida. Repetir no cambia nada. Una de otro restaurante no existe. */
export function atenderLlamada(rid, id, ahora = new Date()) {
  const llamada = db.prepare('SELECT id FROM llamadas WHERE id = ? AND restaurante_id = ?').get(id, rid);
  if (!llamada) throw new ErrorApi(404, 'llamada_no_existe', 'Esa llamada no existe.');
  db.prepare('UPDATE llamadas SET atendida_en = ? WHERE id = ? AND atendida_en IS NULL').run(ahora.toISOString(), id);
  return { ok: true };
}

/** F36: llamadas sin atender y la ronda de hoy que más lleva esperando en cocina. */
export function leerAhora(rid, ahora = new Date()) {
  const fila = db.prepare(
    `SELECT mesa, estado, enviado_en FROM pedidos WHERE restaurante_id = ? AND fecha = ? AND estado IN ('recibido', 'preparando')
     ORDER BY enviado_en, numero LIMIT 1`,
  ).get(rid, fechaMadrid(ahora));
  return {
    llamadas_pendientes: llamadasPendientes(rid).length,
    retrasada: fila ? { mesa: fila.mesa, minutos: minutosDesde(fila.enviado_en, ahora), estado: fila.estado } : null,
  };
}
