# Oficina pixel-art — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** web local que anima a los agentes de Claude Code a partir de sus hooks.
**Architecture:** los hooks http de Claude Code hacen POST a `server.js`, que aplica `aplicarEvento` sobre un estado en memoria y envía el estado completo por SSE a `index.html`, que lo dibuja en un canvas.
**Tech Stack:** Node 24 (node:http, node:test), HTML + Canvas + EventSource. Sin dependencias.
**Spec:** `doc/trabajo/superpowers/specs/2026-12-14-oficina-pixel-design.md`

## Global Constraints
- Cero dependencias npm. Node ≥ 24.
- El servidor escucha solo en `127.0.0.1:4545` (`PORT` lo sobreescribe).
- Textos de la interfaz en español de España.
- `estado.js` es un módulo ES sin APIs de Node ni del navegador.

## Review Focus
- Evento con JSON inválido o sin `hook_event_name` → 400, el servidor no se cae. (Task 2, prueba con curl)
- `agent_type` que no es de los 8 (p. ej. `Explore`) → solo aparece en el registro, no rompe. (test `ignora agentes desconocidos`)
- `tool_input` ausente → acción genérica, sin excepción. (test `herramienta sin input`)
- `last_assistant_message` enorme → se recorta a 2000 caracteres. (test `recorta mensaje`)
- La página abierta antes que el servidor, o el servidor reiniciado → EventSource reconecta y muestra «desconectado» mientras tanto. (Task 3, prueba manual)

---

### Task 1: estado.js

**Files:** Create `oficina/estado.js`, Test `oficina/estado.test.js`

**Interfaces — Produces:**
- `AGENTES: string[]` = `['analista','investigador','ideador','arquitecto','frontend','backend','tester','pitch']`
- `estadoInicial(): { fase: 'espera'|'idea'|'codigo', jefe: {estado, accion}, agentes: Record<nombre,{estado:'libre'|'trabajando'|'terminado', accion:string, mensaje:string, archivos:string[]}>, log: {hora:string, texto:string}[] }`
- `describirHerramienta(tool_name: string, tool_input?: object): string`
- `aplicarEvento(estado, evento): estado`: muta y devuelve el mismo objeto; `log` guarda los últimos 50.

- [ ] Tests (node:test + assert):
  - `describirHerramienta('Write',{file_path:'C:\\a\\docs\\plan.md'})` === `'✍️ escribiendo plan.md'`; `('WebSearch',{query:'apis mapas'})` === `'🔍 apis mapas'`; `('Agent',{subagent_type:'analista'})` === `'📣 llamando a analista'`.
  - herramienta sin input: `describirHerramienta('Bash')` no lanza y devuelve un string.
  - SubagentStart analista → `agentes.analista.estado==='trabajando'` y `fase==='idea'`; SubagentStart backend → `fase==='codigo'`.
  - PreToolUse con `agent_type:'analista'`, Write → `accion` actualizada y `archivos` contiene `'plan.md'` una sola vez tras dos Write iguales.
  - PreToolUse sin `agent_type` → cambia `jefe.accion`.
  - SubagentStop → `estado==='terminado'`, `mensaje` = last_assistant_message; recorta mensaje a 2000.
  - ignora agentes desconocidos: SubagentStart `Explore` → `agentes` igual, `log.length===1`.
  - UserPromptSubmit → `jefe.estado==='trabajando'`; Stop → `jefe.estado==='libre'`.
- [ ] Run `node --test oficina/estado.test.js` → FAIL. Implementar. Run → PASS.

### Task 2: server.js

**Files:** Create `oficina/server.js`
**Interfaces — Consumes:** `estadoInicial`, `aplicarEvento` de Task 1.
- [ ] Rutas: `GET /` → `public/index.html`; `GET /estado.js` → `estado.js` (`text/javascript`); `GET /eventos` → SSE, envía el estado al conectar y tras cada evento; `POST /evento` → JSON (límite 1 MB), 400 si es inválido o falta `hook_event_name`, si no responde 200 con `{}` (los hooks http piden JSON); el resto → 404.
- [ ] Verificar: `node oficina/server.js` y luego `curl -s -XPOST localhost:4545/evento -d '{"hook_event_name":"SubagentStart","agent_type":"analista"}'` → `{}`; `curl -s -XPOST ... -d 'x'` → 400; `curl -sN localhost:4545/eventos` muestra `data:` con analista trabajando.

### Task 3: public/index.html

**Files:** Create `oficina/public/index.html`
**Interfaces — Consumes:** `AGENTES` (import desde `/estado.js`) y el JSON de estado que llega por `/eventos`.
- [ ] Canvas 320×180 a escala ×3 con `image-rendering: pixelated`. Suelo de baldosas, 8 mesas en 2 filas, mesa del jefe y zona de café. Sprites dibujados por código: un color y un detalle propio por agente.
- [ ] Animación: `libre` → pasea por la zona de café; `trabajando` → camina a su mesa y teclea (rebote); `terminado` → salta 2 s y vuelve a libre visualmente. Bocadillo HTML encima con `accion`.
- [ ] Panel lateral: clic en un muñeco → nombre, `mensaje`, `archivos`. Abajo el registro; arriba la fase y el punto de conexión (verde/rojo vía `onopen`/`onerror`).
- [ ] Verificar en el navegador con los curl de Task 2: el analista camina a su mesa y aparece el bocadillo.

### Task 4: hooks + prueba real

**Files:** Create `.claude/settings.json`
- [ ] Hooks `UserPromptSubmit`, `SubagentStart`, `SubagentStop`, `PreToolUse` (matcher `*`), `Stop` → `{ "type": "http", "url": "http://127.0.0.1:4545/evento", "timeout": 2 }`.
- [ ] Verificar: con el servidor arrancado, lanzar el subagente `analista` sobre un reto de prueba → la oficina lo muestra trabajando, con bocadillos, y luego terminado con su mensaje. Con el servidor apagado, Claude Code sigue funcionando.
- [ ] Añadir 4 líneas de uso a `CLAUDE.md`.
