# Kit de hackathon con agentes de Claude Code

Equipo de agentes que investiga el reto, planifica, pasa el plan por un jurado y construye el front (React + Vite + Tailwind) y el back (Node + Express + SQLite).

## Arranque (cada compañero)
1. `git clone <url-del-repo>` y abrir la carpeta con Claude Code.
2. Requisitos: Node 24 o superior y Claude Code.
3. Opcional: `node oficina/server.js` y abrir http://localhost:4545 para ver a los agentes trabajando.

## Flujo del día
1. `/hackaton <reto o ruta del PDF>`: investigación, ideas, plan y jurado → `docs/`. **Lo lanza solo una persona.**
2. Revisar y aprobar `docs/plan.md`.
3. `/diseno [estilo]` → `docs/diseno.md`.
4. `/construir solo front` (persona A) y `/construir solo back` (persona B), cada uno en su rama.

## Git
- `main` siempre funciona. Nadie sube directamente a `main`: todo entra por PR.
- Una rama por tarea (`front/...`, `back/...`, `docs/...`), con PR pequeñas cada 1-2 horas.
- Antes de abrir una PR: `git pull origin main` y resolver los conflictos en tu rama.
- Cada uno trabaja en su carpeta: `frontend/`, `backend/` o `docs/`.

Las reglas completas están en [CLAUDE.md](CLAUDE.md).
