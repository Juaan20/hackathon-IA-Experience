# Pitch · La nota que no se pierde

> **BORRADOR.** Escrito el 16/12/2026 a partir de la documentación (`plan.md`, `planIA.md`, `02-investigacion.md`, `04-jurado.md`). **Todavía no hay código de front ni de la mayor parte del back:** todo lo que se cuenta aquí es lo que el plan dice que hará. Antes de presentar, repasad la lista "Pendiente de confirmar" del final.
> Duración supuesta: 3 minutos (no constan las bases). Criterios del jurado: supuestos, los de `01-requisitos.md`, sección 3.

## Reglas para quien hable

- **No decir:** "somos los únicos", "cumplimos la ley", "es seguro" (tampoco del pollo al chilindrón: "la ficha no lo indica y cocina lo sabe").
- **Decir:** "no lo hemos visto en las webs que hemos revisado", "la ficha no indica X", "no consta, pregunta en cocina".
- **Única cifra externa:** la encuesta de 134 adultos con alergia en España (Antich Ferrer et al., *Foods*, 2025). Es una muestra pequeña y no representativa: no la generalicéis a "los españoles".
- **No hay cifra** de cuántas comandas se pierden. No la inventéis: se enseña el error en la demo.
- La IA es **Groq** (`openai/gpt-oss-20b`). Si no hay clave el día de la demo, se dice; no se finge.
- El chatbot del dueño **no entra** en los 3 minutos: se guarda para las preguntas.

## 1. Guion hablado (3 minutos)

Encaja con las escenas de `plan.md`, sección 2. Mismo orden, mismos tiempos. La columna "Acción" es lo que hace quien lleva el ratón; el texto es lo que dice quien presenta.

| Tiempo | Acción (resumen) | Qué se dice |
|---|---|---|
| **0:00-0:10** | Escanear el QR de la mesa 4 con un móvil real. Se proyecta `/mesa/4` | "En una encuesta a 134 adultos con alergia en España, tres de cada cuatro habían tenido una reacción comiendo fuera. Esta es la mesa 4 de un restaurante." |
| **0:10-0:45** | Croquetas caseras de jamón → nota `sin cebolla, es alérgica al marisco` → "Añadir" → "Revisar pedido" → "Recordar para las próximas rondas" | "Pide unas croquetas caseras de jamón y escribe lo mismo que le diría al camarero. La app separa las dos cosas: 'sin cebolla' es un cambio; el marisco es una alergia, crustáceos y moluscos. **El nombre no da ninguna pista. La ficha, sí:** indica posibles trazas de crustáceos y moluscos. Y con un toque, esa alergia se recuerda para las siguientes rondas." |
| **0:45-0:55** | "Enviar con aviso a cocina" | "**No llega como una nota más.** Entra en rojo, la primera de la columna, y cocina no puede empezar a prepararla sin confirmar que ha visto el aviso." |
| **0:55-1:15** | Cocina: "Aviso visto". Esperar al móvil. "Pedir otro plato" | "Cocina lo ha visto… y le pide otro plato. El móvil cambia solo." *(Dos segundos de silencio.)* "**Esas croquetas no han salido de la cocina.**" |
| **1:15-1:45** | "Volver a la carta" → Pollo al chilindrón, sin nota → "Añadir" → "Revisar pedido" → "Enviar pedido". Cocina: "Empezar a preparar" | "Vuelve a la carta y pide un pollo al chilindrón, sin escribir nada. **No ha tenido que repetirlo, y cocina lo sigue sabiendo:** 'Alergias declaradas: crustáceos, moluscos. La ficha no las indica en estos platos.'" |
| **1:45-2:00** | Asistente: `¿Las migas llevan frutos secos?` | "Ahora pregunta por las migas de pastor, que no tienen la ficha revisada: 'No consta, pregunta en cocina'. **Si el dato no está, no se lo inventa.**" |
| **2:00-2:30** *(con clave y frase probada)* | "Revisar pedido" en las dos pestañas de la mesa 5. No se envía nada | "Una frase que no está en ninguna lista: 'a mi hija los bichos con pinzas y antenas la mandan al hospital'. Con IA: crustáceos en rojo, y lo dice: 'Lo ha entendido la IA'. Sin IA no lo entiende, pero la nota no se descarta: queda en ámbar para que cocina la revise. **Sin IA entiende menos, pero la nota nunca se pierde.** Y el aviso lo decide el código, no la IA: la IA puede añadir alérgenos, nunca quitarlos." |
| **2:00-2:30** *(sin clave, o si la frase falló)* | No se abre nada | "**Todo lo que habéis visto lo ha decidido el código, sin IA.** La IA, cuando está, solo puede añadir alérgenos, nunca quitarlos." *(Se pasa al panel antes; no se rellena el hueco con escenas nuevas.)* |
| **2:30-2:45** | Pestaña de `/panel` | "Y esto es lo que ve el dueño: mesa 4, pollo al chilindrón, **más 9,18 € de margen**. Es el mismo pedido: una sola fuente de datos. Las croquetas anuladas no aparecen: **lo que no se sirve no suma.**" |
| **2:45-3:00** | Cierre, con la pantalla de cocina | "En las webs que hemos revisado no hemos visto que la nota se cruce con la ficha y llegue marcada a cocina. Eso es *La nota que no se pierde*. Somos [nombres del equipo]. Gracias." |

**Si vais justos en el ensayo:** se quita primero la pestaña de `?ia=no` (en la escena 2:00 solo se enseña la de IA).

**Fuera de tiempo y opcional:** invitar al jurado a escanear una mesa con su móvil (D5). Ojo: los móviles en la misma wifi comparten cupo de IA (8 llamadas por minuto e IP).

## 2. Diapositivas

Pocas: la demo es la protagonista. Se proyectan solo antes y después de la demo.

| # | Título | Contenido |
|---|---|---|
| 1 | **La nota que no se pierde** | "Escribes 'sin cebolla, es alérgica al marisco' y llega a cocina como una alerta roja, no como una nota más." · Nombre del equipo |
| 2 | **Tres de cada cuatro** | "En una encuesta a 134 adultos con alergia en España, tres de cada cuatro habían tenido una reacción comiendo fuera." · Fuente: Antich Ferrer et al., *Foods*, 2025 (muestra pequeña, no representativa) |
| 3 | **Lo que ya existe y el hueco** | Carta QR con los 14 alérgenos y asistentes con IA ya existen · Lo que no hemos visto en las webs revisadas: leer la nota libre, cruzarla con la ficha y que el choque llegue marcado a cocina |
| 4 | *Demo en directo* | (Pantalla dividida: móvil `/mesa/4` y `/cocina`) |
| 5 | **La IA entiende, el código decide** | La IA solo puede añadir alérgenos, nunca quitarlos · Las respuestas de alérgenos son plantillas del código: nunca "seguro" · Sin IA, todo sigue funcionando con un diccionario y la nota literal llega siempre |
| 6 | **Un solo pedido, dos usos** | El pedido del QR alimenta el panel del dueño: margen por plato · Lo anulado no suma · (Solo si existe:) chatbot: "¿Qué producto me sale más rentable el martes?" |

## 3. Plan B si algo falla en directo

| Fallo | Qué se hace |
|---|---|
| La IA no responde o no hay clave | Variante "sin clave" de la escena 2:00. Nada más cambia: el resto de la demo no usa la IA para decidir |
| Falla la wifi o el despliegue | Demo en local en el portátil. Si tampoco, **vídeo de respaldo** grabado en M8 |
| El QR no abre | Abrir la URL de la mesa 4 a mano |
| "Hoy" del panel sale vacío | "Reiniciar demo" en el momento (y la próxima vez, reiniciar el mismo día) |
| Pide la clave en `/cocina` o `/panel` | Se había cerrado la pestaña: escribirla. Para evitarlo, no cerrar las pestañas tras la preparación |
| "Mis alergias" ya marcada de un ensayo | Desmarcarla antes de empezar (la preparación lo incluye) |

## 4. Preguntas probables del jurado

| Pregunta | Respuesta corta |
|---|---|
| **¿Qué pasa si la IA falla?** | "Nada se rompe. Si tarda más de 3,5 segundos, da error o se acaba el cupo, se usa el diccionario sin enseñar ningún error. El aviso lo decide siempre el código, y la nota literal llega siempre a cocina; lo que no se entiende va en ámbar, para revisar. Lo habéis visto: con `?ia=no` sigue funcionando." |
| **¿Por qué nunca decís "seguro"?** | "Porque no lo sabemos. La ficha puede estar incompleta y puede haber contaminación cruzada. Decimos lo que sabemos: 'la ficha no indica crustáceos, confírmalo con el personal'. Si la ficha no está revisada, 'no consta, pregunta en cocina'. Las respuestas de alérgenos las escribe una plantilla del código, no la IA, y el código rechaza 'seguro', 'apto' y sus femeninos." |
| **Si lo hace un diccionario, ¿para qué la IA?** | "Para las frases que nadie mete en una lista, como 'los bichos con pinzas'. La IA solo puede añadir alérgenos, nunca quitarlos, y no tocamos el diccionario para que la IA luzca." *(Solo si se ha enseñado la escena 2:00. Si no, decir que está programado y probado con IA simulada, sin más.)* |
| **Chatbot del dueño: "¿Qué producto me sale más rentable el martes?"** | Enseñarlo en `/panel`. "La IA, o el diccionario, solo entiende la pregunta: qué día y qué orden. No escribe SQL ni calcula: el código ejecuta la misma consulta que el panel. Si la IA redacta la respuesta, solo la aceptamos si todos sus números están en la respuesta del código y nombra el mismo plato; si no, sale la plantilla." Respuesta esperada: el plato que más margen total deja los martes, según los datos de El Somarda (no lo sabemos sin arrancar la app: miradlo en el panel antes de la demo) *(cifras: ver "Pendiente de confirmar")* |
| **La alergia es un dato de salud. ¿Dónde acaba?** | "Va con el pedido, sin nombre. El servidor no guarda las notas ni las preguntas en sus registros. 'Mis alergias' solo vive en ese móvil y se borra al día siguiente. El estado solo lo ve el móvil que pidió, por eso otro comensal de la mesa no ve nada. Con IA, la nota sale a un proveedor externo (Groq): por eso hoy usamos datos inventados y existe el modo sin IA. Para uso real haría falta una revisión legal." |
| **¿Cuánto cuesta la IA?** | "Hoy, cero: usamos el nivel gratuito de Groq, con un cupo diario de peticiones que de sobra cubre la demo. Hacemos una sola llamada por pedido, y solo si hay nota; una por pregunta del asistente; y como mucho dos en el chatbot. Además limitamos a 8 llamadas por minuto e IP. Si se acaba el cupo, sigue funcionando con el diccionario. El proveedor se cambia en un único archivo." *(No dar cifras de coste a escala: no las tenemos.)* |
| **¿Y si no detecta una alergia y alguien acaba en el hospital?** | "Es una ayuda, no sustituye a preguntar. La nota literal llega siempre, lo no entendido va marcado y nunca decimos que un plato sea seguro. Si la nota dice 'alérgico' y no sabemos a qué (por ejemplo, al kiwi), sale un aviso rojo para que avisen al personal." |
| **Qamarero ya manda notas a cocina y Comandia ya filtra alérgenos. ¿Qué aportáis?** | "Cruzamos la nota con la ficha antes de enviarla, y cocina tiene que confirmar el aviso y puede pedir otro plato. No lo hemos visto en las webs que hemos revisado." |
| **¿Quién garantiza que la ficha está bien?** | "El restaurante. Si no está revisada, la app dice 'no consta'. Hoy no hay editor de fichas: sería lo siguiente." |
| **¿Cocina no acabará pulsando "Aviso visto" sin leer?** | "Es un riesgo real. Por eso se ve el ingrediente exacto y el cliente puede corregir un aviso falso con 'No es una alergia'. Habría que medirlo en un servicio real." |
| **¿Puedo pedir desde casa por la mesa 4?** | "Hoy sí. Lo siguiente es un código aleatorio por mesa." |
| **¿Lo habéis probado con un restaurante?** | Decid la verdad. Si da tiempo, enseñad la comanda roja a alguien que trabaje en cocina antes de presentar y citadlo. |

## 5. Cómo cumplimos cada criterio (supuestos)

| Criterio | En una línea |
|---|---|
| Impacto | La alergia escrita en una nota llega en rojo a cocina, que puede pedir otro plato: las croquetas con posibles trazas de marisco no salen. |
| Innovación | Cruzar el texto libre de la nota con la ficha antes de enviarla; no lo hemos visto en las webs revisadas. |
| Ejecución técnica | Flujo completo QR → revisión → cocina → estado → panel, en directo, que sigue funcionando sin IA. |
| Diseño | Rojo para el choque y ámbar para lo dudoso, siempre con texto e icono, no solo color. |
| Presentación | Empieza por el alérgeno, enseña un caso de error ("no consta") y termina con la historia cerrada. |

## 6. Pendiente de confirmar cuando el código exista

- [x] **Clave de Groq:** sí, probada el 16/12 con `openai/gpt-oss-20b` (plan gratis: 100 peticiones/día y 8.000 tokens/min). Decide qué variante de la escena 2:00 se dice y si la diapositiva 5 puede hablar de la IA "en acción".
- [x] **Frase de los "bichos con pinzas":** 20/20 con el modelo real el 16/12 usando `…con pinzas y antenas…`. Si falla una en el ensayo, otra frase y actualizar el guion.
- [ ] **Textos exactos en pantalla:** "Lo ha entendido la IA", "Modo sin IA", "Cocina te pide que elijas otro plato…", "Alergias declaradas: …". El guion los cita: que coincidan con el front.
- [ ] **Margen del pollo al chilindrón en el panel:** que salga "+9,18 €" y la mesa 4 la primera en "Hoy". **Ojo:** 9,18 € es un cálculo a mano (14,50 € sin el 10 % de IVA = 13,18 €, menos 4,00 € de coste), sin comprobar con la app: verificadlo antes de la demo.
- [ ] **Chatbot (etapa 3):** ¿se ha construido? Si se recorta, quitarlo de la diapositiva 6 y de las respuestas. Si existe, confirmar las cifras reales de la respuesta del martes (el plan espera 44 unidades y 415,36 € con el seed; no decirlas hasta verlas en pantalla).
- [ ] **Previsión (etapa 4):** no se menciona en el pitch. Si se construye, valorar una línea en la diapositiva 6.
- [ ] **Tiempos:** cronometrar el guion entero en un ensayo; sobre todo la espera del móvil en 0:55 (consulta cada 2,5 s).
- [ ] **Duración, formato y criterios reales** de la organización: ajustar tiempos y la sección 5.
- [ ] **URL final y QR impresos** (Railway o plan B) y **vídeo de respaldo** grabado.
- [ ] **Nombres del equipo** para la diapositiva 1 y el cierre.
- [ ] **Decisión 7 de `plan.md`** (en alérgenos explica una plantilla, no la IA): si cambia, revisar la respuesta "¿Por qué nunca decís seguro?".
