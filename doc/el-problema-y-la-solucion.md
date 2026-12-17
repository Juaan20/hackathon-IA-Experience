# El problema y la solución

## El problema

En un bar o restaurante, el pedido pasa de la boca del cliente a la libreta del camarero y de ahí a cocina. En ese camino se pierden cosas: un «sin cebolla» que no llega, un plato que sale mal, una espera larga hasta que alguien toma nota. Lo más grave es una **alergia**. Si un cliente dice «es alérgica al marisco» y eso queda como una nota más, cocina puede servirle algo que no debe.

El reto planteaba cinco necesidades:

1. Que los pedidos no se pierdan ni salgan mal.
2. Que el cliente sepa en qué punto está su pedido.
3. Que las dudas sobre alérgenos se resuelvan sin interrumpir al personal.
4. Que el dueño sepa cuánto preparar cada día.
5. Que el dueño sepa qué plato le deja más margen.

Dato de contexto: en una encuesta a 134 adultos con alergia en España (Antich Ferrer et al., *Foods*, 2025), tres de cada cuatro habían tenido una reacción comiendo fuera. Es una muestra pequeña y no representativa, así que sirve como orden de magnitud, no como cifra general.

## La solución: La Comanda

Cada mesa tiene un QR. El cliente lo escanea con el móvil y ve la carta con los alérgenos de cada plato.

- **El cliente** pide desde el móvil y escribe notas en lenguaje normal: «sin cebolla, es alérgica al marisco». La app separa el cambio («sin cebolla») de la alergia («marisco»), la compara con la ficha del plato y **avisa antes de enviar**. Después puede seguir el estado del pedido desde el mismo móvil. También puede preguntar a un asistente si un plato lleva un alérgeno.
- **Cocina** ve el pedido con el aviso de alergia en rojo y en primera posición. No puede empezar a prepararlo sin confirmar que ha visto el aviso. Si no puede servir ese plato, pulsa «Pedir otro plato» y el cliente lo ve en su móvil.
- **Sala** cobra la mesa desde una pantalla propia (efectivo o tarjeta, con IVA desglosado).
- **El dueño** ve en un panel el margen de cada plato, las ventas de hoy, cuánto preparar según el mismo día de las semanas anteriores y un chatbot al que preguntar con palabras normales («¿qué producto me sale más rentable el martes?»). Desde ahí también edita la carta y las fichas de alérgenos.

El mismo pedido alimenta la cocina y el panel: hay una sola fuente de datos.

## Dónde entra la IA y dónde no

La regla del proyecto es **la IA entiende, el código decide**.

- La IA ayuda a entender frases que ninguna lista prevé («a mi hija los bichos con pinzas y antenas la mandan al hospital» → crustáceos) y a redactar las respuestas del chatbot.
- **El código decide siempre** si hay un aviso de alergia, con la ficha del plato. La IA solo puede añadir alérgenos, nunca quitarlos, y nunca afirma que un plato sea «seguro»: dice qué indica la ficha, y si el dato no está, «No consta, pregunta en cocina».
- Si la IA falla, tarda o no hay clave, la aplicación sigue funcionando con un diccionario. La nota del cliente llega siempre a cocina.

## Qué no pretende ser

- No sustituye a preguntar al personal: es una ayuda.
- No es un TPV completo: no hay facturas, cierres de caja ni datáfono.
- Las fichas de alérgenos las rellena el restaurante; si una ficha está incompleta, la app lo dice.
- La demo usa datos inventados. Con IA activada, la nota del cliente sale a un proveedor externo (Groq); para uso real haría falta una revisión legal.
