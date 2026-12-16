// Único proveedor de IA (Groq). Nunca lanza: cualquier fallo devuelve null.
// No escribe en consola nada de lo que envía o recibe.

const URL_GROQ = 'https://api.groq.com/openai/v1/chat/completions';
let bloqueadoHasta = 0;

export function iaConfigurada() {
  return Boolean(process.env.IA_API_KEY?.trim());
}

function tiempoMaximo() {
  const ms = Number(process.env.IA_TIMEOUT_MS);
  return Number.isFinite(ms) && ms > 0 ? ms : 3500;
}

function bloquear(segundos) {
  bloqueadoHasta = Date.now() + segundos * 1000;
}

export async function pedirJson({ sistema, usuario, esquema }) {
  if (!iaConfigurada() || Date.now() < bloqueadoHasta) return null;

  const modelo = process.env.IA_MODELO || 'openai/gpt-oss-20b';
  const cuerpo = {
    model: modelo,
    messages: [
      { role: 'system', content: sistema },
      { role: 'user', content: usuario },
    ],
    temperature: 0,
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'respuesta', strict: true, schema: esquema },
    },
  };
  if (modelo.startsWith('openai/gpt-oss')) cuerpo.reasoning_effort = 'low';

  // AbortController + setTimeout (y no AbortSignal.timeout) para poder probarlo con temporizadores simulados.
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), tiempoMaximo());
  try {
    const res = await fetch(URL_GROQ, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.IA_API_KEY.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cuerpo),
      signal: control.signal,
    });

    if (res.status === 429) {
      const espera = Number(res.headers.get('Retry-After'));
      bloquear(Number.isFinite(espera) && espera >= 1 ? Math.min(espera, 300) : 60);
      return null;
    }
    if (res.status === 401 || res.status === 403) {
      bloquear(300);
      return null;
    }
    if (!res.ok) return null;

    const datos = await res.json();
    const objeto = JSON.parse(datos.choices[0].message.content);
    return objeto !== null && typeof objeto === 'object' && !Array.isArray(objeto) ? objeto : null;
  } catch {
    return null;
  } finally {
    clearTimeout(temporizador);
  }
}
