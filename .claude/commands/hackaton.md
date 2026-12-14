---
description: Fase de idea del hackathon - analiza el reto, investiga, propone ideas y genera docs/plan.md para aprobar
argument-hint: "<texto del reto o ruta a un archivo con las bases>"
---
Vamos a preparar la fase de idea del hackathon. El reto es:

$ARGUMENTS

Sigue estos pasos en orden. Usa los subagentes indicados con la herramienta Agent:

1. Guarda el reto en `docs/00-reto.md`. Si es una ruta a un archivo (PDF, md, txt), léelo y copia su texto. Si `$ARGUMENTS` está vacío, pide el reto y para.
2. **En paralelo** (los dos en el mismo mensaje):
   - `analista`: "Analiza el reto de `docs/00-reto.md` y escribe `docs/01-requisitos.md`."
   - `investigador`: "Investiga el reto de `docs/00-reto.md` y escribe `docs/02-investigacion.md`."
3. `ideador`: "Lee `docs/00-reto.md`, `docs/01-requisitos.md` y `docs/02-investigacion.md` y escribe `docs/03-ideas.md`."
4. `arquitecto`: "Lee `CLAUDE.md` y todo `docs/` y escribe `docs/plan.md`."
5. `jurado`: "Evalúa `docs/plan.md` como jurado del hackathon y escribe `docs/04-jurado.md`."
6. `arquitecto` (una sola ronda): "Lee `docs/04-jurado.md` y actualiza `docs/plan.md`: arregla cualquier requisito en riesgo y aplica las mejoras con mejor relación puntos/horas que quepan en el tiempo. Las que no quepan van a «Si sobra tiempo». Añade al final una sección «Cambios tras el jurado»."
7. Revisa tú mismo `docs/plan.md` frente a la checklist de `docs/01-requisitos.md`. Si falta algún requisito obligatorio, pide al `arquitecto` que lo corrija.
8. **Para aquí y no escribas código.** Enseña al equipo:
   - La idea en una frase y el guion de la demo.
   - La nota del jurado (antes y después de los cambios) y el momento «wow».
   - El MVP y el reparto entre las 3 personas.
   - Los 3 riesgos principales y su plan B.
   - Las ambigüedades del reto que convendría preguntar a la organización.
   - Termina con: "Revisad `docs/plan.md`. Cuando esté aprobado, ejecutad `/diseno` para elegir cómo se ve y después `/construir`. Si queréis cambiar algo, decídmelo y actualizo el plan."
