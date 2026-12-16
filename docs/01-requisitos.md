# Requisitos · Reto 6, Hostelería sin esperas

> Fuente: `docs/00-reto.md`, que es el análisis del equipo y no las bases oficiales. No tenemos los criterios del jurado ni los enunciados originales de P1-P5.
> Lo que no sale literalmente del texto lleva la marca **(supuesto)**.
> Si hay contradicción, manda la "Decisión del equipo (16/12, 9:40)".

## 1. Resumen del reto

1. **Problema:** pedidos que se pierden o salen mal y dudas sobre alérgenos en un restaurante; además, saber cuánto preparar y qué plato es más rentable.
2. **Para quién:** clientes en mesa, equipo de sala y cocina, y dueño de un restaurante ficticio de unos 60 cubiertos.
3. **Qué esperan ver (supuesto):** una demo que empieza por el alérgeno: QR de mesa → carta → pedido → cocina → estado en el mismo QR, y después el panel del dueño.

### Qué es cada problema

| | Contenido según el equipo | Prioridad |
|---|---|---|
| P1 | Pedido desde el QR que llega bien a cocina | Núcleo |
| P2 | Estado del pedido en el mismo QR | Núcleo |
| P3 | Carta con alérgenos y asistente | Núcleo |
| P4 | Previsión: cuánto preparar | Se recorta la primera |
| P5 | Rentabilidad por producto: panel y chatbot del jefe | El chatbot se recorta el segundo; el panel se queda |

## 2. Requisitos obligatorios

### 2.1 Núcleo: no se recorta

> "El núcleo (QR → pedido → cocina → estado + alérgenos) no se recorta."

**Carta y alérgenos (P3)**

- [ ] **N1.** Cada mesa tiene su QR, que abre la carta de esa mesa. — *"Bar-restaurante con un QR en cada mesa"*
- [ ] **N2.** La carta es interactiva y muestra los alérgenos de cada plato. — *"Carta interactiva con alérgenos (P3)"*
- [ ] **N3.** Cada plato tiene una ficha de ingredientes con los 14 alérgenos del Reglamento (UE) 1169/2011. — *"a partir de la ficha de ingredientes con los 14 alérgenos del Reglamento (UE) 1169/2011"*
- [ ] **N4.** Un asistente con IA responde dudas de alérgenos usando solo la ficha de cada plato. — *"un asistente que responde solo con la ficha de cada plato"*
- [ ] **N5.** Si el dato no está, el asistente dice "no consta, pregunta en cocina". — *"si el dato no está, el asistente dice 'no consta, pregunta en cocina'"*
- [ ] **N6.** Todas las preguntas de prueba se responden igual que la ficha. — *"Está conseguido cuando todas las preguntas de prueba se responden igual que la ficha"*

**Pedido y cocina (P1)**

- [ ] **N7.** El cliente pide desde el propio QR. — *"Pedido desde el propio QR, estilo buffet de sushi"*
- [ ] **N8.** El pedido admite notas en texto libre, que se convierten en modificaciones claras en la pantalla de cocina. — *"pedido con notas → pantalla de cocina"*; *"convierte las peticiones habladas en modificaciones claras en la pantalla de cocina"*
- [ ] **N9.** Un pedido con modificaciones llega a cocina sin errores y queda marcado si choca con un alérgeno. — *"Está conseguido cuando un pedido con modificaciones llega a cocina sin errores y queda marcado si choca con un alérgeno"*
- [ ] **N10.** El aviso de alérgeno es visible y sale antes de que el pedido llegue a cocina. — *"avisa antes de que llegue a cocina"*; *"avisos visibles"*

**Estado (P2)**

- [ ] **N11.** El cliente ve el estado de su pedido en el mismo QR. — *"estado del pedido en el mismo QR (P1, y P2 de regalo)"*

**Reglas de la IA y la seguridad**

- [ ] **N12.** La IA entiende la pregunta, el código decide o calcula y la IA lo explica. — *"la IA entiende la pregunta → el código decide o calcula → la IA lo explica"*
- [ ] **N13.** La IA nunca decide si un plato es seguro ni genera un "seguro". — *"La IA nunca calcula cifras ni decide si un plato es seguro"*; *"nunca un 'seguro' generado por IA"*
- [ ] **N14.** Si la IA falla, se puede pedir a mano y el aviso de alérgenos sigue funcionando. — *"Si la IA falla o no responde, la comanda se puede hacer a mano y el aviso de alérgenos sigue funcionando"*

**Demo**

- [ ] **N15.** La demo empieza por el alérgeno. — *"la demo tiene que empezar por el alérgeno"*
- [ ] **N16.** La demo enseña un caso de error. — *"avisos visibles y caso de error en la demo"*

### 2.2 Comprometido, fuera del núcleo: panel de rentabilidad (P5)

No está en el núcleo, pero tampoco en el orden de recorte. Va después del núcleo.

- [ ] **C1.** Panel del dueño que muestra qué producto es más rentable, con el margen por plato. — *"qué producto es más rentable (P5)"*; *"panel del dueño con margen por plato"*
- [ ] **C2.** Los pedidos del QR alimentan el panel. — *"Los pedidos del QR alimentan el panel: una misma fuente de datos"*

### 2.3 Recortable, en este orden si vamos tarde

> "Orden de recorte si vamos tarde: 1) P4 previsión, 2) chatbot del jefe (queda el panel)."

- [ ] **R1. Se recorta primero:** previsión de cuánto preparar (P4), con la media del mismo día de semanas anteriores. — *"cuánto preparar según el mismo día de semanas anteriores (P4)"*; *"previsión por media del mismo día de la semana"*
- [ ] **R2. Se recorta segundo:** chatbot del jefe sobre los datos. Las cifras las calcula el código. — *"chatbot del jefe sobre los datos ('¿qué producto me sale más rentable el martes?')"*

Orden de construcción que se deduce: núcleo → panel P5 → chatbot → P4.

## 3. Criterios del jurado

**Todo es supuesto:** no tenemos los criterios ni los pesos. No se inventan porcentajes.

| Criterio (supuesto) | Qué lo demuestra en este proyecto |
|---|---|
| Impacto | Evita un error de salud (alérgenos) y pedidos mal hechos |
| Innovación | Alérgenos con decisión determinista e IA que solo entiende y explica; no es otro TPV |
| Ejecución técnica | El flujo QR → cocina → estado funciona en directo y aguanta un fallo de la IA |
| Diseño | Carta clara en el móvil y avisos imposibles de pasar por alto |
| Presentación | Empieza por el alérgeno y enseña el caso de error |

## 4. Restricciones

**Tiempo**
- Hoy es miércoles 16/12/2026. El núcleo debía quedar terminado hoy: *"terminar el miércoles"*.
- Punto de control el jueves 17/12 a las 10:00: núcleo terminado, con tests y desplegado. Viene del alcance anterior (ver A3).
- La hora de entrega final y la duración de la presentación no constan.

**Tecnología** (la fija el `CLAUDE.md` del proyecto, no el reto)
- Frontend: React, Vite y Tailwind CSS v4, en JavaScript.
- Backend: Node 24, Express y `node:sqlite`.
- Tests: Vitest, `supertest` y Testing Library.
- El reto no indica tecnologías obligatorias o prohibidas ni proveedor de IA.

**Datos y APIs**
- No consta que la organización dé datos ni APIs. Los datos son inventados: *"Datos inventados"*.
- Cliente ficticio: carta y menú del día, unos 60 cubiertos, 2 turnos, 4 personas en sala y 3 en cocina.
- P5 necesita coste y precio por plato; P4 necesita ventas de semanas anteriores. Hay que crearlos como datos de ejemplo **(supuesto)**.

**Formato de entrega**
- No consta (repositorio, vídeo, URL o diapositivas).

## 5. Ambigüedades

### Contradicciones dentro del documento

| # | Contradicción | Interpretación propuesta |
|---|---|---|
| A1 | P2 está en "Si sobra tiempo", pero la decisión lo mete en el núcleo ("estado"). | Es núcleo. Manda la decisión más reciente. |
| A2 | P5 era un extra "sin IA"; ahora se hace y hay chatbot con IA. | Panel sin IA y chatbot aparte. Si se recorta el chatbot, P5 sigue completo. |
| A3 | El alcance anterior solo permite P5 y P4 con el núcleo terminado, con tests y desplegado el jueves a las 10:00. La decisión no repite esa condición. | Mantenerla como punto de control: no contradice la decisión y protege el núcleo. Si no se cumple, se aplica el orden de recorte. |
| A4 | El alcance anterior ordena "P5 y luego P4"; la decisión dice que se hacen los cinco. | Coinciden en la práctica: P4 es lo último y lo primero que cae. |
| A5 | La propuesta original y la frase de P1 hablan de una comanda del equipo de sala con peticiones "habladas"; la idea nueva es que pida el cliente desde el QR. | Pide el cliente y escribe las notas. Sin voz ni pantalla propia de camarero. |
| A6 | "No competir como TPV", pero carta QR y pantalla de cocina ya las tienen otros. | Son el soporte; lo que se vende es la seguridad con alérgenos. |

### Dudas que resuelve el equipo

| # | Duda | Interpretación propuesta |
|---|---|---|
| A7 | "Estilo buffet de sushi": ¿varias rondas o precio fijo? | Varias rondas por mesa, con precio por plato. Con precio fijo, el margen por plato perdería sentido. |
| A8 | ¿Un choque con un alérgeno bloquea el pedido o solo lo marca? | Avisa al cliente, pide confirmación y, si sigue, llega marcado a cocina. El texto dice "queda marcado", no "se bloquea". |
| A9 | ¿Cómo funciona el aviso sin IA si la alergia va en texto libre? | El cliente también marca sus alérgenos en una lista fija. Es lo que hace posible N14. |
| A10 | ¿Qué se muestra cuando no hay choque? | "La ficha no incluye X", nunca "es seguro". Si la ficha está incompleta, "no consta, pregunta en cocina". |
| A11 | "Sin gambas" en un plato con crustáceos: ¿quita el aviso? | No. Se mantiene y lo decide cocina, porque puede haber trazas. |
| A12 | "Más rentable": ¿margen por unidad o margen total vendido? | Enseñar los dos y ordenar por margen total del periodo. Decir siempre cuál se usa. |
| A13 | ¿Cuántas semanas usa la previsión? | Las 4 últimas con el mismo día de la semana. |
| A14 | ¿Cuáles son las "preguntas de prueba" de P3? No existen todavía. | Escribir una lista corta con respuesta esperada, incluido un caso "no consta". |
| A15 | ¿El panel y la cocina necesitan contraseña? No se menciona. | Sin registro de usuarios en la demo. Decirlo como límite conocido si se despliega en público. |

### Preguntas para la organización

1. ¿Cuáles son los criterios del jurado y sus pesos?
2. ¿Cuáles son los enunciados originales de P1-P5? ¿Hay que resolverlos todos o puntúa más resolver bien uno o dos? **Es la más importante:** puede cambiar el alcance.
3. ¿Cuál es la hora límite y qué se entrega (repositorio, URL, vídeo, diapositivas)?
4. ¿Cuánto dura la presentación? ¿Hay demo en directo y turno de preguntas?
5. ¿Es obligatorio que esté desplegado?
6. ¿Hay proveedor de IA, claves o créditos? ¿Alguna herramienta prohibida?

## 6. Lo que NO piden

Descartado de forma expresa:
- Pagos, reservas, delivery y stock. — *"nada de pagos, reservas, delivery ni stock"*
- Competir como TPV completo. — *"No competir como TPV"*
- Que la IA calcule cifras o decida si un plato es seguro.

No aparece en el texto, así que no se hace:
- Reconocimiento de voz.
- Registro o cuentas de usuario.
- Aplicación móvil nativa.
- Varios restaurantes o integración con TPV existentes.
- Modelos de predicción avanzados: P4 es una media.
- Carta en varios idiomas.
- Editor de carta o de fichas.
