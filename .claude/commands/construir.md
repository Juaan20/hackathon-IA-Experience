---
description: Fase de código del hackathon - construye frontend y backend en paralelo según doc/plan.md, luego tests y pitch
argument-hint: "[opcional: solo front | solo back | instrucciones extra]"
---
Vamos a construir el proyecto del hackathon a partir de `doc/plan.md`, que ya está aprobado. Instrucciones extra del equipo: $ARGUMENTS

1. Comprueba que existe `doc/plan.md`. Si no existe, di que primero hay que ejecutar `/hackaton <reto>` y para. Si no existe `doc/diseno.md`, pregunta si se ejecuta antes `/diseno` (recomendado) o si se sigue con el estilo por defecto.
2. Si la carpeta no es un repositorio git, pregunta si lo inicializamos (`git init` + `.gitignore` con `node_modules`, `dist`, `.env`, `*.db`).
3. **En paralelo** (los dos en el mismo mensaje), salvo que las instrucciones extra digan "solo front" o "solo back":
   - `frontend`: "Construye `frontend/` siguiendo `CLAUDE.md`, `doc/plan.md` y `doc/diseno.md`."
   - `backend`: "Construye `backend/` siguiendo `CLAUDE.md` y `doc/plan.md`."
4. Integración: arranca el backend (`npm run dev` en `backend/`) y el frontend (`npm run dev` en `frontend/`) en segundo plano. Comprueba que el front recibe datos reales del back por el proxy `/api`. Si no cuadran con el contrato, corrige el lado que se desvía del plan.
5. **En paralelo**:
   - `tester`: "Escribe y ejecuta los tests de `backend/` y `frontend/` según `doc/plan.md`."
   - `pitch`: "Prepara `doc/pitch.md` según `doc/plan.md` y lo que hace realmente el código."
6. Resume para el equipo:
   - Cómo arrancarlo: qué terminal, qué carpeta y qué comando para el back y para el front.
   - Qué funciona, qué es todavía un mock y el estado de los tests.
   - Los siguientes pasos de la sección "Si sobra tiempo" del plan.
