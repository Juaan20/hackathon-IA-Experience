---
description: Paso de diseño del hackathon - te pregunta cómo quieres que se vea la app y genera doc/diseno.md, que seguirá el agente frontend
argument-hint: "[opcional: describe el estilo que quieres, p. ej. oscuro futurista con morado]"
---
Vamos a decidir cómo se ve la app del hackathon. Lo que ha dicho el equipo sobre el estilo: $ARGUMENTS

1. Lee `doc/trabajo/00-reto.md` y `doc/plan.md` (sobre todo las pantallas y el guion de la demo) para saber quién la va a usar y qué se va a enseñar. Si no existe `doc/plan.md`, avisa de que conviene ejecutar antes `/hackaton`, pero sigue si el equipo quiere.
2. Si el equipo no ha descrito el estilo arriba, o falta algo importante, pregúntalo **todo en una sola ronda** con la herramienta AskUserQuestion. Propón opciones que encajen con este reto concreto:
   - Estilo general: por ejemplo minimalista y limpio, futurista/tech, cálido y cercano, divertido y colorido, o corporativo serio.
   - Modo: claro, oscuro o los dos.
   - Color principal: propón 3 que encajen con el tema del reto.
   - Referencias: webs o apps cuyo estilo les guste. Se responden con «Other».
3. Si tienes disponible la skill `frontend-design:frontend-design`, invócala ahora para afinar la dirección estética (tipografía con personalidad, composición, detalles memorables), siempre dentro de lo que ha elegido el equipo. Si no la tienes, sigue sin ella.
4. Escribe `doc/diseno.md`, la guía que seguirá el agente `frontend`:
   - **Dirección estética** en 3 frases y la sensación que debe transmitir.
   - **Paleta** en hex: principal, acento, fondo, superficie, borde, texto, texto suave, éxito, aviso y error. Debe tener contraste suficiente (WCAG AA). Añade el bloque `@theme` de Tailwind v4 listo para pegar en `src/index.css`.
   - **Tipografía**: fuentes de Google Fonts (títulos y texto), con su `<link>` y la escala de tamaños.
   - **Componentes** con sus clases de Tailwind: botón principal, botón secundario, tarjeta, input, barra de navegación, badge, estado vacío, skeleton de carga y aviso de error.
   - **Movimiento**: qué se anima, duración y curva, respetando `prefers-reduced-motion`.
   - **Iconos e imágenes**: qué librería de iconos usar (por ejemplo `lucide-react`) y el estilo de ilustraciones o fotos.
   - **Boceto en texto** de la pantalla principal de la demo.
   - **Prohibido**: lo que no debe aparecer (por ejemplo gradientes morados genéricos o emojis como iconos).
5. Enseña al equipo un resumen: paleta, fuentes y la sensación general. Termina con: "Si os gusta, ejecutad `/construir`. Si queréis cambiar algo, decídmelo y actualizo `doc/diseno.md`."
