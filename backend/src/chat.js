// Chatbot del dueño: diccionario, plantillas y validador de la redacción de la IA (docs/planIA.md, tarea 6).
import { normalizar } from './provisional.js';

const DIAS = ['domingos?', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabados?'];
const DIAS_PLURAL = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

// Por prioridad: la primera lista con alguna coincidencia decide el orden.
const ORDENES = [
  ['margen_unidad', ['por unidad', 'por unidades']],
  ['unidades', ['vendido', 'vendidos', 'vende', 'venden', 'vendo', 'unidades', 'ventas', 'demanda', 'salida', 'salidas', 'mas vendido']],
  ['margen_total', ['rentable', 'rentables', 'rentabilidad', 'margen', 'margenes', 'beneficio', 'beneficios', 'ganancia', 'ganancias']],
];

const PROHIBIDAS = /(?<![\p{L}\d])(segur[oa]s?|apt[oa]s?)(?![\p{L}\d])/u;
const NUMEROS = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
const euros = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const contiene = (texto, patron) => new RegExp(`(?<![\\p{L}\\d])${patron}(?![\\p{L}\\d])`, 'u').test(texto);

export function interpretarConDiccionario(pregunta) {
  const texto = normalizar(pregunta);
  const dias = DIAS.flatMap((patron, i) => (contiene(texto, patron) ? [i] : []));
  const orden = ORDENES.find(([, palabras]) => palabras.some((p) => contiene(texto, p)))?.[0] ?? null;
  const ambiguo = dias.length > 1;
  return { dia_semana: dias.length === 1 ? dias[0] : null, orden, ambiguo };
}

export function construirPlantilla({ consulta, platos }) {
  if (platos.length === 0) return 'No hay ventas en los últimos 28 días con esos datos.';

  const { nombre, unidades, margen_total_centimos, margen_unidad_centimos } = platos[0];
  const dia = consulta.dia_semana === null
    ? 'En los últimos 28 días'
    : `Los ${DIAS_PLURAL[consulta.dia_semana]} de los últimos 28 días`;
  const cuantas = `${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`;
  const total = euros.format(margen_total_centimos / 100);

  if (consulta.orden === 'margen_unidad') {
    return `${dia}, el plato con más margen por unidad es ${nombre}: ${euros.format(margen_unidad_centimos / 100)} € por unidad y ${cuantas}.`;
  }
  if (consulta.orden === 'unidades') {
    return `${dia}, el plato más vendido es ${nombre}: ${cuantas} y ${total} € de margen total.`;
  }
  return `${dia}, el plato con más margen total es ${nombre}: ${total} € con ${cuantas}.`;
}

// "1.234,56" → 1234.56
const numeros = (texto) => (texto.match(NUMEROS) ?? []).map((n) => Number(n.replaceAll('.', '').replace(',', '.')));

// La redacción solo vale si nombra el mismo plato, no dice palabras prohibidas
// y no trae ningún número que no esté en la plantilla (puede omitir alguno).
export function validarRedaccion(texto, plantilla, nombrePlato) {
  if (typeof texto !== 'string' || !texto.trim() || texto.length > 500) return false;
  const normal = normalizar(texto);
  if (PROHIBIDAS.test(normal)) return false;
  if (!nombrePlato || !normal.includes(normalizar(nombrePlato))) return false;

  const permitidos = new Set(numeros(plantilla));
  const usados = numeros(texto);
  return usados.length > 0 && usados.every((n) => permitidos.has(n));
}
