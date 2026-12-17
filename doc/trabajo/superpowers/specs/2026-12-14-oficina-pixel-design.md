# Oficina pixel-art de agentes — diseño corto

**Para qué:** ver en una web, en directo, qué agente del hackathon está trabajando y qué hace, mientras el chat sigue en Claude Code.

**Objetivos:** oficina pixel-art con el jefe (sesión principal) + 8 agentes; se mueven al empezar/terminar; bocadillo con la acción actual; clic → último mensaje y archivos escritos; registro de eventos; indicador de fase (espera / idea / código).
**No objetivos:** chat dentro de la web, guardar historial, multiusuario, copiar el aspecto de Pixel Agents.
**Anti-objetivo:** que la oficina ralentice o rompa Claude Code (si el servidor está apagado, Claude sigue igual).

**Enfoques considerados:**
1. Hooks `http` → servidor Node sin dependencias → HTML + canvas. **Elegido**: cero instalación.
2. Igual pero página en React + Vite: más montaje sin ganancia para una herramienta interna.
3. Leer los transcript `.jsonl`: más frágil. Descartado.

**Decidido:**
- Carpeta `oficina/`: `estado.js` (lógica pura, la comparten navegador y test), `server.js` (node:http, SSE, solo 127.0.0.1, puerto 4545), `public/index.html`, `estado.test.js` (node:test).
- Hooks en `.claude/settings.json`: UserPromptSubmit, SubagentStart, SubagentStop, PreToolUse, Stop → `type: http`, `http://127.0.0.1:4545/evento`, timeout 2 s.
- Fase idea = analista, investigador, ideador, arquitecto. Fase código = frontend, backend, tester, pitch.

**Queda al constructor:** dibujo exacto de sprites, colores, animaciones.
