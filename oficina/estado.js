// Lógica pura: convierte los eventos de los hooks de Claude Code en "quién hace qué".
// La usan a la vez server.js (Node) y index.html (navegador).

export const AGENTES = ['analista', 'investigador', 'ideador', 'arquitecto', 'jurado', 'frontend', 'backend', 'tester', 'pitch'];
const FASE_IDEA = new Set(AGENTES.slice(0, 5));
const MAX_LOG = 50;
const MAX_MENSAJE = 2000;

export function estadoInicial() {
  const agentes = {};
  for (const a of AGENTES) agentes[a] = { estado: 'libre', accion: '', mensaje: '', archivos: [] };
  return { fase: 'espera', jefe: { estado: 'libre', accion: '' }, agentes, log: [] };
}

const nombreArchivo = (ruta = '') => ruta.split(/[\\/]/).pop();

export function describirHerramienta(tool, input = {}) {
  switch (tool) {
    case 'Write': return `✍️ escribiendo ${nombreArchivo(input.file_path)}`;
    case 'Edit': return `✏️ editando ${nombreArchivo(input.file_path)}`;
    case 'Read': return `📖 leyendo ${nombreArchivo(input.file_path)}`;
    case 'WebSearch': return `🔍 ${input.query ?? 'buscando en la web'}`;
    case 'WebFetch': try { return `🌐 leyendo ${new URL(input.url).host}`; } catch { return '🌐 leyendo una web'; }
    case 'Bash': case 'PowerShell': return `💻 ${(input.command ?? 'terminal').slice(0, 40)}`;
    case 'Agent': case 'Task': return `📣 llamando a ${input.subagent_type ?? 'un agente'}`;
    case 'Glob': case 'Grep': return '🔎 buscando en el código';
    default: {
      const [, servidor, accion] = String(tool).match(/^mcp__(.+)__(.+)$/) ?? [];
      return servidor ? `🔌 ${servidor}: ${accion}` : `⚙️ ${tool ?? 'trabajando'}`;
    }
  }
}

// SubagentStop no siempre trae last_assistant_message: lo sacamos del historial .jsonl del agente.
// El informe va en la herramienta SubagentHandback o, si no, como texto del último mensaje del asistente.
export function ultimoMensaje(jsonl) {
  const lineas = jsonl.split('\n').reverse();
  for (const l of lineas) {
    let e; try { e = JSON.parse(l); } catch { continue; }
    if (e.type !== 'assistant' || !Array.isArray(e.message?.content)) continue;
    const handback = e.message.content.find((c) => c.type === 'tool_use' && c.name === 'SubagentHandback');
    if (handback) return String(handback.input?.message ?? '');
    const texto = e.message.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
    if (texto) return texto;
  }
  return '';
}

export function aplicarEvento(estado, ev) {
  const nombre = ev.agent_type;
  const agente = estado.agentes[nombre];
  let texto = ev.hook_event_name;

  switch (ev.hook_event_name) {
    case 'UserPromptSubmit':
      Object.assign(estado.jefe, { estado: 'trabajando', accion: '💬 leyendo tu mensaje' });
      texto = 'Jefe: nuevo mensaje';
      break;
    case 'Stop':
      Object.assign(estado.jefe, { estado: 'libre', accion: '' });
      texto = 'Jefe: termina';
      break;
    case 'SubagentStart':
      texto = `${nombre} empieza`;
      if (!agente) break;
      Object.assign(agente, { estado: 'trabajando', accion: '🚶 yendo a su mesa' });
      estado.fase = FASE_IDEA.has(nombre) ? 'idea' : 'codigo';
      break;
    case 'SubagentStop':
      texto = `${nombre} termina`;
      if (!agente) break;
      Object.assign(agente, { estado: 'terminado', accion: '✅ ¡hecho!', mensaje: String(ev.last_assistant_message ?? '').slice(0, MAX_MENSAJE) });
      break;
    case 'PreToolUse': {
      const accion = describirHerramienta(ev.tool_name, ev.tool_input ?? {});
      if (agente) {
        agente.accion = accion;
        const ruta = ev.tool_input?.file_path;
        if ((ev.tool_name === 'Write' || ev.tool_name === 'Edit') && ruta && !agente.archivos.includes(nombreArchivo(ruta))) {
          agente.archivos.push(nombreArchivo(ruta));
        }
        texto = `${nombre}: ${accion}`;
      } else if (!nombre) {
        estado.jefe.accion = accion;
        texto = `Jefe: ${accion}`;
      } else {
        texto = `${nombre}: ${accion}`; // subagente que no es de los 8 (p. ej. Explore)
      }
      break;
    }
  }

  estado.log.push({ hora: new Date().toLocaleTimeString('es-ES'), texto });
  if (estado.log.length > MAX_LOG) estado.log.splice(0, estado.log.length - MAX_LOG);
  return estado;
}
