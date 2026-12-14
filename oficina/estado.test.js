import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGENTES, estadoInicial, describirHerramienta, aplicarEvento, ultimoMensaje } from './estado.js';

test('ultimoMensaje saca el informe del historial del agente', () => {
  const linea = (o) => JSON.stringify(o);
  const conHandback = [
    linea({ type: 'user', message: { content: 'hola' } }),
    'esto no es json',
    linea({ type: 'assistant', message: { content: [{ type: 'text', text: 'pensando' }] } }),
    linea({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'SubagentHandback', input: { message: 'Informe final' } }] } }),
    linea({ type: 'user', message: { content: [{ type: 'tool_result' }] } }),
  ].join('\n');
  assert.equal(ultimoMensaje(conHandback), 'Informe final');
  const soloTexto = linea({ type: 'assistant', message: { content: [{ type: 'text', text: 'A' }, { type: 'text', text: 'B' }] } });
  assert.equal(ultimoMensaje(soloTexto), 'A\nB');
  assert.equal(ultimoMensaje(''), '');
});

const ev = (hook_event_name, extra = {}) => ({ hook_event_name, ...extra });

test('describe herramientas', () => {
  assert.equal(describirHerramienta('Write', { file_path: 'C:\\a\\docs\\plan.md' }), '✍️ escribiendo plan.md');
  assert.equal(describirHerramienta('WebSearch', { query: 'apis mapas' }), '🔍 apis mapas');
  assert.equal(describirHerramienta('Agent', { subagent_type: 'analista' }), '📣 llamando a analista');
});

test('herramientas MCP con nombre legible', () => {
  assert.equal(describirHerramienta('mcp__Claude_Browser__computer', {}), '🔌 Claude_Browser: computer');
});

test('herramienta sin input', () => {
  assert.equal(typeof describirHerramienta('Bash'), 'string');
});

test('estado inicial tiene los 9 agentes libres', () => {
  const s = estadoInicial();
  assert.equal(AGENTES.length, 9);
  assert.ok(AGENTES.every((a) => s.agentes[a].estado === 'libre'));
  assert.equal(s.fase, 'espera');
});

test('SubagentStart pone a trabajar y cambia la fase', () => {
  const s = estadoInicial();
  aplicarEvento(s, ev('SubagentStart', { agent_type: 'analista' }));
  assert.equal(s.agentes.analista.estado, 'trabajando');
  assert.equal(s.fase, 'idea');
  aplicarEvento(s, ev('SubagentStart', { agent_type: 'jurado' }));
  assert.equal(s.fase, 'idea');
  aplicarEvento(s, ev('SubagentStart', { agent_type: 'backend' }));
  assert.equal(s.fase, 'codigo');
});

test('PreToolUse de un agente actualiza acción y archivos sin duplicar', () => {
  const s = estadoInicial();
  const w = ev('PreToolUse', { agent_type: 'analista', tool_name: 'Write', tool_input: { file_path: '/x/plan.md' } });
  aplicarEvento(s, w);
  aplicarEvento(s, w);
  assert.equal(s.agentes.analista.accion, '✍️ escribiendo plan.md');
  assert.deepEqual(s.agentes.analista.archivos, ['plan.md']);
});

test('PreToolUse sin agent_type es del jefe', () => {
  const s = estadoInicial();
  aplicarEvento(s, ev('PreToolUse', { tool_name: 'Read', tool_input: { file_path: '/x/CLAUDE.md' } }));
  assert.equal(s.jefe.accion, '📖 leyendo CLAUDE.md');
});

test('SubagentStop termina y recorta mensaje', () => {
  const s = estadoInicial();
  aplicarEvento(s, ev('SubagentStop', { agent_type: 'ideador', last_assistant_message: 'hola' }));
  assert.equal(s.agentes.ideador.estado, 'terminado');
  assert.equal(s.agentes.ideador.mensaje, 'hola');
  aplicarEvento(s, ev('SubagentStop', { agent_type: 'ideador', last_assistant_message: 'x'.repeat(5000) }));
  assert.equal(s.agentes.ideador.mensaje.length, 2000);
});

test('ignora agentes desconocidos', () => {
  const s = estadoInicial();
  const antes = JSON.stringify(s.agentes);
  aplicarEvento(s, ev('SubagentStart', { agent_type: 'Explore' }));
  assert.equal(JSON.stringify(s.agentes), antes);
  assert.equal(s.log.length, 1);
});

test('jefe trabaja con el prompt y descansa con Stop', () => {
  const s = estadoInicial();
  aplicarEvento(s, ev('UserPromptSubmit'));
  assert.equal(s.jefe.estado, 'trabajando');
  aplicarEvento(s, ev('Stop'));
  assert.equal(s.jefe.estado, 'libre');
});

test('el log guarda solo los últimos 50', () => {
  const s = estadoInicial();
  for (let i = 0; i < 60; i++) aplicarEvento(s, ev('Stop'));
  assert.equal(s.log.length, 50);
});
