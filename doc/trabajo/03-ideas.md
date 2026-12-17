# 03 · Ideas

Base: `doc/trabajo/01-requisitos.md` (N1-N16, C1-C2, R1-R2) y `doc/trabajo/02-investigacion.md`.

**Igual en los tres enfoques:** P1-P5, la IA entiende → el código decide o calcula → la IA explica, y el orden de recorte: primero P4, después el chatbot del jefe. Solo cambian el ángulo, la experiencia y la demo.

Los criterios del jurado no constan. "Por qué puntúa" se apoya en los criterios supuestos de los requisitos.

## 1. Tres enfoques

### A. La nota que no se pierde (recomendado)

> Escribes "sin cebolla, es alérgica al marisco" y la alergia llega a cocina como una alerta roja, no como una nota más.

- **Qué ve el usuario en la demo:**
  1. En el móvil, la mesa 4 pide "Arroz meloso de setas" y escribe la nota. El nombre no da pistas, pero la ficha dice que lleva fumet de gamba.
  2. Antes de enviar, la app separa la nota en dos: modificación (sin cebolla) y alergia (marisco → crustáceos y moluscos). Señala el ingrediente que choca.
  3. El cliente cambia de plato o confirma. Si confirma, la comanda entra en cocina en rojo.
  4. Cocina marca que ha visto el aviso y el cliente lo ve en su móvil.
  5. Cierre con el panel del dueño: ese mismo pedido ya cuenta en el margen.
- **Por qué puntúa:** un problema de salud que se entiende sin explicación (impacto), el cruce de la nota con la ficha (innovación) y dos pantallas que reaccionan entre sí (ejecución).
- **Dificultad:** media.
- **Riesgo:** avisar de más. "Extra de queso" o "no soy alérgico al gluten" pueden hacer saltar el diccionario. Se reduce dejando que el cliente lo corrija antes de enviar. La nota literal llega siempre a cocina.

### B. La carta que te conoce

> Marcas o cuentas tus alergias al sentarte y toda la carta se adapta a ti, ronda tras ronda.

- **Qué ve el usuario en la demo:** escanea, marca "crustáceos" o escribe "soy celíaco" y la carta se reordena: los platos que chocan quedan señalados con el motivo. El perfil acompaña cada ronda, y la nota libre se sigue cruzando con la ficha antes de ir a cocina. Cierre con el panel.
- **Por qué puntúa:** diseño vistoso y beneficio inmediato para el cliente.
- **Dificultad:** media.
- **Riesgo:** es lo más parecido a Comandia y Cartia, que ya anuncian filtro por alergia y camarero IA. Además, en una mesa con varias personas hay que aclarar de quién es cada alergia.

### C. El servicio en directo

> El jurado es la sala: cada uno escanea su mesa, pide con una alergia y ve cómo reacciona el restaurante entero.

- **Qué ve el usuario en la demo:** empieza con una comanda con alergia. Después el jurado pide desde varias mesas, la cocina se llena en la pantalla grande y destacan las comandas en rojo. El panel del dueño se mueve con cada pedido.
- **Por qué puntúa:** participa el jurado y se ve que es un sistema completo (presentación y ejecución).
- **Dificultad:** alta.
- **Riesgo:** depende de la wifi, de móviles ajenos y de un posible tope de 10 peticiones de IA por minuto en Groq. Con muchas comandas a la vez, el alérgeno pierde protagonismo y puede parecer otro TPV.

| | A. La nota | B. La carta | C. El servicio |
|---|---|---|---|
| Protagonista | La nota y la cocina | El perfil del cliente | La sala completa |
| Se distingue de lo visto | Más | Menos | Intermedio |
| Dificultad | Media | Media | Alta |
| Depende de la wifi del evento | Poco | Poco | Mucho |

## 2. Recomendación: A

1. **Ataca el hueco aparente.** Ninguna de las webs revisadas describe el cruce de la nota libre con la ficha y el aviso en cocina. No prueba que nadie lo haga.
2. **La demo ya es el núcleo.** Casi todo lo que se enseña es obligatorio (N7-N11), así que el esfuerzo no se va en adornos.
3. **Aguanta los recortes.** Si caen P4 y el chatbot, la historia sigue entera.
4. **Encaja con 3 personas:** móvil del cliente; cocina y panel; backend con las reglas, los datos y el despliegue.

De B se toma solo la lista fija de alérgenos, necesaria para que funcione sin IA (N14). De C, que un miembro del jurado pueda escanear una mesa al final, como momento opcional.

**Orden:** núcleo y despliegue → D1-D3 → panel P5 → D4 → chatbot → P4. D5 no bloquea nada.

## 3. Diferenciadores "wow"

Todos funcionan sin clave de IA: el diccionario detecta las alergias y una regla sencilla ("sin X") detecta las modificaciones. Lo que no se entiende llega literal a cocina, marcado "revisar".

El coste es el tiempo de los agentes de `/construir`: estimación aproximada que incluye escribir el código, pasar los tests y corregir. Lo que hacen las personas va aparte y sin cifra, porque depende de vosotros.

| # | Diferenciador | Qué se recuerda | Coste (agente) | Qué hace el equipo |
|---|---|---|---|---|
| D1 | **La nota se desmonta a la vista.** "Sin cebolla" pasa a etiqueta neutra y "alérgica al marisco" a etiqueta roja, unida al ingrediente: "fumet de gamba → crustáceos". | Se ve qué entendió la app y qué dice la ficha | ~0,1 h | Probar frases reales en el móvil |
| D2 | **Cocina confirma que lo ha visto.** La comanda roja no pasa a "preparando" hasta pulsar "Aviso visto". El móvil muestra "Cocina ha visto tu aviso de crustáceos". | El aviso va y vuelve | ~0,1 h | Comprobarlo con dos pantallas |
| D3 | **Apagamos la IA en directo.** Se repite la misma nota en modo sin IA y el choque vuelve a salir. | La seguridad no depende de la IA | ~0,05 h | Ensayarlo; también quitando la clave |
| D4 | **El pedido de la demo mueve el panel.** La venta de la mesa 4 entra en el margen a la vista de todos. | Una sola fuente de datos | ~0,05 h, con el panel ya hecho | Comprobar que el cambio se aprecia |
| D5 | **El jurado escanea una mesa.** Un QR impreso para que pidan ellos al final. | Lo han tocado | Casi 0: los QR ya son N1 | Imprimir con el dominio final y probar con datos móviles |

Condiciones para el arquitecto:

- **D1:** lo que aporte solo la IA sale como etiqueta, sin señalar palabras de la nota. La IA puede añadir alérgenos, nunca quitarlos.
- **D2:** "Aviso visto" significa solo eso. Nunca "seguro" ni "apto".
- **D3:** el modo sin IA se aplica a esa petición (por ejemplo, un parámetro en la URL), no a todo el servidor. Así nadie apaga la IA a los demás.
- **D5:** si se agota el cupo de IA, se usa el diccionario sin mostrar un error.

**Caso de error de la demo (N16):** preguntar por la "Tarta del día", con la ficha sin revisar. Respuesta: "No consta, pregunta en cocina". Es corto y no añade desarrollo, solo un dato de ejemplo.

**Si falta tiempo**, se quita D5, luego D4. D1, D2 y D3 sostienen la historia.

## 4. Mejoras sobre lo que ya existe

Según lo que cuentan sus webs. "No lo menciona" no significa "no lo tiene".

| Lo que hay | Nuestra mejora |
|---|---|
| Qamarero envía la nota con la comanda; no menciona que la cruce con la ficha | La nota se convierte en datos y se cruza antes de enviar |
| Comandia quita con reglas los platos con alérgenos declarados; no dice que la restricción llegue a cocina | El choque llega marcado y cocina confirma que lo ha visto |
| Cartia admite "sin cebolla"; en su ejemplo, la IA afirma que un plato "es sin gluten" | Decide el código y el texto es "la ficha no indica X, confírmalo con el personal" |
| Glop y Last.app ya anuncian IA para el negocio | No se vende como novedad. Valor propio: las cifras las calcula el código y se dice qué periodo y qué margen se usan |

**Frase para el pitch:** "En las webs que hemos revisado no hemos visto que la nota del cliente se cruce con la ficha y llegue marcada a cocina." No decir "somos los únicos" ni "cumplimos la ley".

## 5. Ideas descartadas

| Idea | Por qué no |
|---|---|
| Vender "carta QR + alérgenos + camarero IA" como novedad | Ya existe en España |
| Sello verde "plato seguro para ti" | Choca con N13, aunque lo ponga el código: una ficha no descarta trazas |
| Que la IA proponga un plato "apto" | Choca con N13. El cliente vuelve a la carta y elige |
| Quitar el aviso si la nota dice "sin gambas" | Puede haber trazas o más crustáceo en la receta. Lo decide cocina |
| Bloquear el pedido si hay choque | Lo acordado es avisar, pedir confirmación y marcar (A8) |
| Dictar la nota por voz | Fuera de alcance y frágil en una sala con ruido |
| Foto del plato para detectar alérgenos | La IA estaría decidiendo. Choca con N12 y N13 |
| Deducir alérgenos con Open Food Facts | Son productos envasados y la web no garantiza los datos |
| Que la IA escriba SQL en el chatbot del jefe | Riesgo de cifras falsas. Elige entre consultas ya escritas |
| Previsión con aprendizaje automático, clima o festivos | P4 es una media y es lo primero que se recorta |
| Pagos, reservas, delivery o stock | Descartados de forma expresa |
| Carta en varios idiomas, editor de carta o cuentas de usuario | No se piden y quitan tiempo al núcleo |
| Simulador de sala llena con pedidos automáticos | Distrae del alérgeno. Basta con datos de ejemplo realistas |
