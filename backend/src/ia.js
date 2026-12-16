// 6.3: único módulo que habla con el proveedor de IA (Groq). Nunca lanza errores ni registra textos.
const URL_GROQ = 'https://api.groq.com/openai/v1/chat/completions';

export const iaConfigurada = () => Boolean(process.env.IA_API_KEY?.trim());

export async function pedirJson({ sistema, usuario, esquema }) {
  if (!iaConfigurada()) return null;
  const modelo = process.env.IA_MODELO || 'openai/gpt-oss-20b';
  const ms = Number(process.env.IA_TIMEOUT_MS);
  try {
    const respuesta = await fetch(URL_GROQ, {
      method: 'POST',
      signal: AbortSignal.timeout(ms > 0 ? ms : 3500),
      headers: { Authorization: `Bearer ${process.env.IA_API_KEY.trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelo,
        temperature: 0,
        messages: [
          { role: 'system', content: sistema },
          { role: 'user', content: usuario },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'respuesta', strict: true, schema: esquema } },
        ...(modelo.startsWith('openai/gpt-oss') && { reasoning_effort: 'low' }),
      }),
    });
    if (!respuesta.ok) return null;
    const datos = JSON.parse((await respuesta.json()).choices[0].message.content);
    return datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : null;
  } catch {
    return null;
  }
}
