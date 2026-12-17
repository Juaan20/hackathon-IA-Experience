// F23: el agente del dueño redacta correos. El borrador no envía nada; el envío real es una acción aparte,
// explícita y confirmada por el dueño, con un proveedor configurado en el servidor.
import { ErrorApi, datosNoValidos } from './app.js';
import { leerConfigCorreo } from './correoConfig.js';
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

/** Valida {destinatario, asunto, cuerpo, confirmar: true} para un envío real. */
export function validarEnvio(cuerpo) {
  const { destinatario, asunto, cuerpo: texto, confirmar } = cuerpo ?? {};
  if (confirmar !== true) throw datosNoValidos('Falta confirmar el envío del correo.');
  const email = typeof destinatario === 'string' ? destinatario.trim() : '';
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw datosNoValidos('El email del destinatario no es válido.');
  if (typeof asunto !== 'string' || !asunto.trim() || asunto.length > MAX_ASUNTO) {
    throw datosNoValidos(`El asunto es obligatorio y admite hasta ${MAX_ASUNTO} caracteres.`);
  }
  if (typeof texto !== 'string' || !texto.trim() || texto.length > MAX_CUERPO) {
    throw datosNoValidos(`El mensaje es obligatorio y admite hasta ${MAX_CUERPO} caracteres.`);
  }
  return { destinatario: email, asunto: asunto.trim(), cuerpo: texto };
}

const NO_ENVIADO = 'No se ha podido enviar el correo. Inténtalo de nuevo.';

/**
 * Envía el correo por el proveedor configurado (Brevo o Resend) con fetch. El remitente es el email del dueño
 * de la sesión (`remitente`). Lanza ErrorApi si algo falla; nunca registra el cuerpo ni la clave.
 * Sin configuración responde 404 (la ruta no existe para el cliente).
 */
export async function enviarCorreo(cuerpo, { remitente, nombre = '' } = {}) {
  const { destinatario, asunto, cuerpo: texto } = validarEnvio(cuerpo);
  const config = leerConfigCorreo();
  if (!config) throw new ErrorApi(404, 'ruta_no_encontrada', 'Esa ruta no existe.');
  const emailRemitente = typeof remitente === 'string' ? remitente.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRemitente)) {
    throw new ErrorApi(500, 'error_interno', 'Algo ha fallado. Inténtalo de nuevo.');
  }
  const nombreLimpio = typeof nombre === 'string' ? nombre.trim() : '';

  let peticion;
  if (config.proveedor === 'resend') {
    peticion = {
      url: 'https://api.resend.com/emails',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: {
        from: nombreLimpio ? `${nombreLimpio} <${emailRemitente}>` : emailRemitente,
        to: [destinatario],
        subject: asunto,
        text: texto,
      },
    };
  } else {
    peticion = {
      url: 'https://api.brevo.com/v3/smtp/email',
      headers: { 'api-key': config.apiKey, 'Content-Type': 'application/json' },
      body: {
        sender: { email: emailRemitente, ...(nombreLimpio && { name: nombreLimpio }) },
        to: [{ email: destinatario }],
        subject: asunto,
        textContent: texto,
      },
    };
  }

  let respuesta;
  try {
    respuesta = await fetch(peticion.url, {
      method: 'POST',
      headers: peticion.headers,
      body: JSON.stringify(peticion.body),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ErrorApi(502, 'correo_no_enviado', NO_ENVIADO);
  }
  if (!respuesta.ok) throw new ErrorApi(502, 'correo_no_enviado', NO_ENVIADO);
  const datos = await respuesta.json().catch(() => null);
  const id = typeof datos?.id === 'string' ? datos.id : typeof datos?.messageId === 'string' ? datos.messageId : null;
  return { ok: true, id };
}
