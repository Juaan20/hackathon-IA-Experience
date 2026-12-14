---
description: Fase de código del hackathon - construye frontend y backend en paralelo según docs/plan.md, luego tests y pitch
argument-hint: "[opcional: solo front | solo back | instrucciones extra]"
---
Vamos a construir el proyecto del hackathon a partir de `docs/plan.md`, que ya está aprobado. Instrucciones extra del equipo: $ARGUMENTS

1. Comprueba que existe `docs/plan.md`. Si no existe, di que primero hay que ejecutar `/hackaton <reto>` y para. Si no existe `docs/diseno.md`, pregunta si se ejecuta antes `/diseno` (recomendado) o si se sigue con el estilo por defecto.
2. Si la carpeta no es un repositorio git, pregunta si lo inicializamos (`git init` + `.gitignore` con `node_modules`, `dist`, `.env`, `*.db`).
3. **En paralelo** (los dos en el mismo mensaje), salvo que las instrucciones extra digan "solo front" o "solo back":
   - `frontend`: "Construye `frontend/` siguiendo `CLAUDE.md`, `docs/plan.md` y `docs/diseno.md`."
   - `backend`: "Construye `backend/` siguiendo `CLAUDE.md` y `docs/plan.md`."
4. Integración: arranca el backend (`npm run dev` en `backend/`) y el frontend (`npm run dev` en `frontend/`) en segundo plano. Comprueba que el front recibe datos reales del back por el proxy `/api`. Si no cuadran con el contrato, corrige el lado que se desvía del plan.
5. **En paralelo**:
   - `tester`: "Escribe y ejecuta los tests de `backend/` y `frontend/` según `docs/plan.md`."
   - `pitch`: "Prepara `docs/pitch.md` según `docs/plan.md` y lo que hace realmente el código."
6. Resume para el equipo:
   - Cómo arrancarlo: qué terminal, qué carpeta y qué comando para el back y para el front.
   - Qué funciona, qué es todavía un mock y el estado de los tests.
   - Los siguientes pasos de la sección "Si sobra tiempo" del plan.
