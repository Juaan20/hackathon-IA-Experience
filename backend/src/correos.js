// F23: el agente del dueño redacta correos. Solo devuelve el borrador: el servidor nunca envía nada (plan 7.1).
import { datosNoValidos } from './app.js';
import { pedirJson } from './ia.js';

const MAX_ASUNTO = 120;
const MAX_CUERPO = 3000;

const SISTEMA = 'Eres el asistente del dueño de un restaurante en España. Redacta un correo en español de España, '
  + 'claro, educado y breve, a partir de lo que el dueño quiere decir. Firma con el nombre del restaurante. '
  + 'No inventes cifras, fechas, precios ni nombres que no estén en lo que pide el dueño: si faltan, deja un hueco entre corchetes, '
  + 'por ejemplo [fecha]. Devuelve solo JSON con {"asunto": "...", "cuerpo": "..."}. El asunto, de menos de 100 caracteres.';

const ESQUEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['asunto', 'cuerpo'],
  properties: { asunto: { type: 'string' }, cuerpo: { type: 'string' } },
};

/** Valida {objetivo, destinatario?}. El destinatario vacío vale: el dueño lo escribe luego en su correo. */
export function validarBorrador(cuerpo) {
  const { objetivo, destinatario = '' } = cuerpo ?? {};
  if (typeof objetivo !== 'string' || objetivo.trim().length < 3 || objetivo.length > 500) {
    throw datosNoValidos('Escribe qué quieres decir en el correo (de 3 a 500 caracteres).');
  }
  if (typeof destinatario !== 'string' || destinatario.length > 120 || (destinatario.trim() && !destinatario.includes('@'))) {
    throw datosNoValidos('El email del destinatario no es válido.');
  }
  return { objetivo: objetivo.trim(), destinatario: destinatario.trim() };
}

const plantilla = (objetivo, restaurante) => ({
  asunto: `Mensaje de ${restaurante}`,
  cuerpo: `Hola:\n\n${objetivo}\n\nUn saludo,\n${restaurante}`,
});

const valido = (r) => typeof r?.asunto === 'string' && typeof r?.cuerpo === 'string'
  && r.asunto.trim() && r.cuerpo.trim() && r.asunto.length <= MAX_ASUNTO && r.cuerpo.length <= MAX_CUERPO;

/** Devuelve el borrador; con `usarIA` lo intenta con la IA y, si falla, usa la plantilla. */
export async function redactarCorreo(cuerpo, { restaurante, usarIA }) {
  const { objetivo, destinatario } = validarBorrador(cuerpo);
  if (usarIA) {
    const r = await pedirJson({ sistema: SISTEMA, usuario: JSON.stringify({ restaurante, destinatario, objetivo }), esquema: ESQUEMA });
    if (valido(r)) return { destinatario, asunto: r.asunto.trim(), cuerpo: r.cuerpo.trim(), modo: 'ia' };
  }
  return { destinatario, ...plantilla(objetivo, restaurante), modo: 'plantilla' };
}
