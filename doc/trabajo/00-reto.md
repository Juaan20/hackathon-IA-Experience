# Reto 6 · Hostelería sin esperas: análisis

> Nota: este texto es el análisis del equipo, pegado tal cual. No incluye las bases oficiales
> de la organización (criterios del jurado, pesos, formato de entrega ni los enunciados
> originales de P1-P5).

## Idea del equipo (16/12, 9:36)

Bar-restaurante con un QR en cada mesa:

* Carta interactiva con alérgenos (P3).
* Pedido desde el propio QR, estilo buffet de sushi, y estado del pedido en el mismo QR (P1, y P2 de regalo).
* Panel del dueño con análisis de datos: cuánto preparar según el mismo día de semanas anteriores (P4) y qué producto es más rentable (P5).

## Decisión del equipo (16/12, 9:40)

Se hacen P1-P5. IA en dos sitios: asistente de alérgenos en la carta (P3) y chatbot del jefe sobre los datos ("¿qué producto me sale más rentable el martes?"). Patrón para las dos IA: la IA entiende la pregunta → el código decide o calcula → la IA lo explica. La IA nunca calcula cifras ni decide si un plato es seguro. Orden de recorte si vamos tarde: 1) P4 previsión, 2) chatbot del jefe (queda el panel). El núcleo (QR → pedido → cocina → estado + alérgenos) no se recorta.

## Alcance recomendado (anterior)

* Núcleo (problemas declarados P1 y P3), terminar el miércoles: QR de mesa → carta con alérgenos + asistente IA → pedido con notas → pantalla de cocina → estado en el QR.
* Extra (P5 y luego P4), solo si el núcleo está terminado, con tests y desplegado el jueves a las 10:00: panel del dueño con margen por plato y previsión por media del mismo día de la semana.
* Los pedidos del QR alimentan el panel: una misma fuente de datos.

## Propuesta original (referencia)

Problemas 1 + 3 unidos en una "comanda segura": la comanda digital entiende peticiones en lenguaje libre ("sin cebolla, es alérgica al marisco"), cruza los alérgenos con la ficha de cada plato y avisa antes de que llegue a cocina. Además, un asistente responde preguntas de alérgenos usando solo la carta. No competir como TPV (Qamarero, Last.app, Glop, Ágora ya hacen comandero, KDS y carta QR con los 14 alérgenos).

## Frases

* P1: Para el equipo de sala y cocina de un restaurante de 60 cubiertos, resolvemos que los pedidos se pierdan o salgan mal con una comanda digital que convierte las peticiones habladas en modificaciones claras en la pantalla de cocina. Está conseguido cuando un pedido con modificaciones llega a cocina sin errores y queda marcado si choca con un alérgeno.
* P3: Para el personal de sala y los clientes, resolvemos las dudas sobre alérgenos con un asistente que responde solo con la ficha de cada plato. Está conseguido cuando todas las preguntas de prueba se responden igual que la ficha y, si el dato no está, el asistente dice "no consta, pregunta en cocina".

## IA: dónde sí y dónde no

* Sí: entender texto libre (modificaciones, alergias, preguntas) y pasarlo a datos estructurados; redactar respuestas.
* No: decidir si un plato es seguro. Esa decisión es determinista, a partir de la ficha de ingredientes con los 14 alérgenos del Reglamento (UE) 1169/2011.
* Si la IA falla o no responde, la comanda se puede hacer a mano y el aviso de alérgenos sigue funcionando.

## Cliente ficticio

Restaurante de carta y menú del día, unos 60 cubiertos, 2 turnos, 4 personas en sala y 3 en cocina. Datos inventados.

> **Nota (17/12):** los «60 cubiertos» de este apartado y de la frase de P1 son de la fase de idea. La demo final usa **El Somarda, un bar-restaurante de 20 mesas**: ver [`datos-demo.md`](datos-demo.md).

## Riesgos

* Que parezca otro TPV: la demo tiene que empezar por el alérgeno.
* Alérgenos = salud: nunca un "seguro" generado por IA; avisos visibles y caso de error en la demo.
* Alcance: nada de pagos, reservas, delivery ni stock.

## Si sobra tiempo

P5 (margen por plato con escandallo) sin IA, o P2 (estado del pedido visible para el cliente).
