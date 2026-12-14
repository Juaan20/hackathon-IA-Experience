# Hackathon: reglas del equipo

Somos 3 personas con tiempo limitado. El objetivo es **una demo que funcione y que impresione**, no un producto perfecto.

## Flujo
1. `/hackaton <texto del reto>` → fase de idea: analista + investigador → ideador → arquitecto → jurado → arquitecto aplica las mejoras. Deja todo en `docs/` y termina con `docs/plan.md`.
2. El equipo revisa y aprueba `docs/plan.md` (se puede editar a mano).
3. `/diseno [estilo]` → pregunta cómo queréis que se vea y genera `docs/diseno.md` (paleta, fuentes, componentes).
4. `/construir` → fase de código: front y back en paralelo, luego tests y pitch.

## Oficina pixel-art (opcional)
- `node oficina/server.js` y abrir http://localhost:4545: se ve en directo qué agente trabaja y qué hace.
- Funciona con los hooks de `.claude/settings.json`. Si el servidor está apagado, Claude Code sigue igual.
- Tests: `node --test oficina/estado.test.js`. No es parte del proyecto del hackathon: no la toquéis al construir.

## Stack (no cambiar sin acuerdo del equipo)
- **Frontend** (`frontend/`): React + Vite + Tailwind CSS v4 (plugin `@tailwindcss/vite`). JavaScript, no TypeScript, salvo que el plan diga lo contrario.
- **Backend** (`backend/`): Node 24 + Express. Base de datos: `node:sqlite` (incluido en Node, sin dependencias nativas).
- **Tests**: Vitest en ambos. Backend con `supertest`; frontend con Testing Library.
- El frontend llama al backend por `/api/...` usando el proxy de Vite (`server.proxy`) → sin problemas de CORS en desarrollo.

## Reglas
- Prioridad: lo que se enseña en la demo > lo que pide el jurado > todo lo demás.
- El contrato de la API vive en `docs/plan.md`. Front y back lo cumplen tal cual; si hay que cambiarlo, se cambia primero ahí.
- Nada de features que no estén en el plan. Las ideas nuevas van a la sección "Si sobra tiempo" del plan.
- Datos de ejemplo (seed) realistas: la demo tiene que verse llena desde el primer arranque.
- Nunca subir `.env` ni claves. Usar `.env.example`.
- Commits pequeños y frecuentes, mensajes en español.
- Idioma: español de España en textos de la app y en documentación.
