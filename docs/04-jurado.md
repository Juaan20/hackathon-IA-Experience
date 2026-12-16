# 04 · Jurado

> Evaluado el 16/12/2026 sobre `docs/plan.md`. Todavía no hay código: las notas son del plan, no del producto.
> **Supuesto:** las bases no están disponibles. Los criterios salen de `01-requisitos.md` y los pesos los he puesto yo.
> **Las horas son estimaciones de tiempo de agente** (escribir, pasar tests y corregir). La revisión y los ensayos de las personas van aparte, sin cifra, porque no hay base para darla.

## En 30 segundos

- **Nota: 6,35 / 10. Veredicto: cambiar antes.** Son retoques del plan, no un cambio de idea.
- **El fallo más grave está en la historia:** la clienta dice que es alérgica al marisco, la app avisa y la demo termina con cocina **preparándole el arroz con gamba**.
- La idea es buena y el contrato de la API está muy bien atado.

## 1. Requisitos en riesgo

Ninguno queda fuera del plan, pero estos no se cumplen del todo.

| Requisito | Qué falla | Qué hacer |
|---|---|---|
| **N4** Asistente con IA | Sin clave no se puede demostrar; el plan lo reconoce. **Es el riesgo más serio.** | Conseguir la clave hoy y guardar una prueba con `modo: "ia"` |
| **N12** La IA explica | En alérgenos explica una plantilla. Solo se cumple en el chatbot, que es recortable | Mantener la plantilla (protege N13) y contarlo como decisión de seguridad |
| **N11** Estado en el mismo QR | Solo lo ve el móvil que pidió; otro comensal que escanee la mesa 4 no ve nada | Aceptarlo: enseñarlo a toda la mesa expondría alergias. Tener la respuesta lista |
| **C2** El pedido alimenta el panel | Puede no verse en la demo (fallo 1 de la sección 3) | Fijar las horas del seed |

## 2. Puntuación por criterio

| Criterio (supuesto) | Peso (supuesto) | Nota | Por qué |
|---|---|---|---|
| Impacto | 25 % | 7 | Problema de salud que se entiende al instante, pero el aviso no cambia lo que come la clienta |
| Innovación | 20 % | 6 | Cruzar la nota con la ficha se distingue; en la demo, la IA no aporta nada que no haga el diccionario |
| Ejecución técnica | 25 % | 7 | Contrato, estados y tests sólidos; hay huecos en el seed, las falsas alarmas y la segunda ronda |
| Diseño | 15 % | 6 | Rojo y ámbar bien definidos; falta `docs/diseno.md`, y trazas e ingrediente se ven igual de graves |
| Presentación | 15 % | 5 | Empieza bien, pero acaba mal la historia y no dice cómo verá la sala el móvil |

**Total ponderado:** 1,75 + 1,20 + 1,75 + 0,90 + 0,75 = **6,35 / 10**. Con los cinco criterios al mismo peso saldría 6,2: el veredicto no depende de mis pesos.

## 3. Coherencia interna del plan

### Fallos que hay que corregir

| # | Dónde | Qué pasa | Arreglo |
|---|---|---|---|
| 1 | Seed, "Hoy: 8 pedidos `servido`" | No se fija la hora. Si llevan hora de comida y presentáis por la mañana, quedan en el futuro y **tapan el pedido de la mesa 4** en `ultimas` | `enviado_en` = ahora menos X minutos, nunca futuro. Igual para la cocina activa |
| 2 | 7.3 y boceto de cocina | La API ordena del más antiguo al más nuevo; el boceto pone la mesa 4 (13:42) encima de la 11 (13:40). **La comanda roja saldría debajo** | Primero las que tienen aviso sin ver; después, por antigüedad |
| 3 | 6.1 y 6.2, regla 3 | "**Mi novia** es alérgica al marisco" o "sin cebolla **porque** es alérgica al marisco" dejan una palabra suelta y disparan "No hemos identificado toda la alergia". Es rojo, falso y no se puede corregir | Ampliar las palabras que se ignoran (mejora 4) |
| 4 | Pedido en varias rondas | La alergia escrita en la ronda 1 **se olvida en la ronda 2**. Si pide gambas sin repetir la nota, no hay aviso | Botón para recordarla (mejora 6) |
| 5 | Guion 2:30 | La clave va en `sessionStorage`, que es de cada pestaña. Abrir `/panel` en otra obliga a teclear 12 caracteres ante el jurado | Dejar las pestañas abiertas y con la clave puesta |
| 6 | "Reiniciar demo" | No limpia el móvil: "Mis alergias" conserva lo marcado en los ensayos del mismo día | Desmarcarlas antes de empezar |
| 7 | Guion 0:20 | Falta pulsar "Añadir" antes de "Revisar pedido" | Añadir el paso |
| 8 | Sección 9, comandos | Con "solo front" y "solo back" por separado, cada `/construir` intenta después integrar y probar sin la otra mitad | Una persona lanza `/construir únicamente la etapa 1 de docs/plan.md`: ya trabaja en paralelo |

### Lo que he revisado y cuadra

- Posiciones de "marisco" en la nota (28-35), objeto Pedido, transiciones y errores 409.
- Q1-Q13 contra las fichas y el diccionario. Los 14 alérgenos aparecen en el seed.
- Margen del arroz (9,44 €), fechas y ejemplo de la previsión.
- Entrecot es el primero en general y Arroz meloso los martes. Con el seed actual salen **44** arroces en martes, no 45: el plan ya dice que esas cifras son ilustrativas, así que no las copiéis al pitch.

## 4. ¿Cabe en el tiempo? ¿Sobra algo?

**El código cabe.** Estimo entre 0,5 y 1 h de agente para la etapa 1, y entre 0,3 y 0,5 h para las etapas 2-4. **El cuello de botella sois vosotros:** aprobar el plan, conseguir la clave de IA, verificar Railway, probar en un móvil real y ensayar. Empezad hoy por ahí.

| Qué sobra o estorba | Qué haría |
|---|---|
| Diez decisiones pendientes | Aceptar 1-8 tal cual. Solo necesitan dueño la 9 (clave de IA) y la 10 (Railway) |
| Redacción con IA en el chatbot y comprobación de sus números | Es lo más frágil para lo poco que se ve. Primera versión con plantilla; a cambio, N12 queda parcial |
| Previsión (P4) | Mantenerla última y fuera del guion. Antes de recortarla, preguntad si puntúa resolver los cinco problemas |
| Chatbot dentro de los 3 minutos | Fuera del guion: guardadlo para las preguntas |

No recortaría las correcciones ("No es una alergia") ni "Reiniciar demo": el primero compensa los avisos de más y el segundo salva los ensayos.

## 5. Lo que me haría olvidar este proyecto

1. **"Me avisáis de que el arroz lleva gamba y se lo cocináis igual."** "Aviso visto" es un acuse de recibo, no una solución. Cocina no puede rechazar ni cambiar nada, y lo habéis dejado en "Si sobra tiempo".
2. **"¿Y la IA para qué está?"** La frase estrella la resuelve entera una lista de palabras. Apagar la IA no impresiona si antes nadie la ha visto hacer nada.
3. **"He escrito mi frase y me ha salido una alarma absurda."** En cuanto el jurado escanee y ponga "mi novia…", verá un aviso falso. Si todo sale en rojo, cocina deja de mirar el rojo.

## 6. Mejoras para ganar

Ordenadas por puntos/horas. "Total" es lo que sube la nota ponderada.

| # | Mejora | Criterio que sube | Total | Horas (est.) | Puntos/h |
|---|---|---|---|---|---|
| 1 | Preparar la proyección y las pestañas | Presentación +1 | +0,15 | 0,01 | 15 |
| 2 | Una frase que solo entiende la IA | Innovación +1, Ejecución +0,5 | +0,33 | 0,03 | 11 |
| 3 | Horas del seed y orden de cocina | Ejecución +0,5, Presentación +0,5 | +0,20 | 0,02 | 10 |
| 4 | Menos falsas alarmas | Ejecución +0,5, Diseño +0,5 | +0,20 | 0,03 | 7 |
| **5** | **Cocina puede pedir otro plato (imprescindible)** | Impacto +1,5, Presentación +1,5 | **+0,60** | 0,10 | 6 |
| 6 | Recordar la alergia en la siguiente ronda | Impacto +0,5, Diseño +0,5 | +0,20 | 0,04 | 5 |
| 7 | Señalar en la carta los platos con un alérgeno marcado | Diseño +0,5 | +0,08 | 0,03 | 3 |

Con todas, el techo estimado es **8,1**. La 5 no es la primera por ratio, pero es la que más sube y la que arregla la historia. La 7 es opcional y va después del núcleo.

**1. Proyección.** Escanear con un móvil real, pero proyectar `/mesa/4` en una ventana estrecha junto a `/cocina`. Antes de empezar: panel abierto con la clave, "Mis alergias" vacía y las notas de la escena de IA ya escritas en dos pestañas.

**2. Frase para la IA.** En la revisión, si la detección tiene `origen: "ia"`, añadir a la etiqueta "Lo ha entendido la IA". Frase candidata: `a mi hija los bichos con pinzas la mandan al hospital`.
- Con IA debería salir crustáceos en rojo. Con `?ia=no`, la nota llega en ámbar, "revisar".
- Necesita clave y **hay que probarla con el modelo real**. Si no acierta siempre, buscad otra frase.
- No quitéis palabras del diccionario para que la IA luzca: sería hacer trampa.

**3. Seed y cocina.** Los fallos 1 y 2 de la sección 3, con un test para cada uno.

**4. Falsas alarmas.**
- Ignorar también: pero, porque, para, me, le, nos, hay, novio, novia, pareja, niño, niña, amigo, amiga, hermano, hermana, abuelo, abuela, también.
- **No tocar** "no", "nunca" ni "tampoco".
- Añadir "no tolera" y "no tolero" a las palabras de alergia; percebe, carabinero y camarón a crustáceos; berberecho, ostra, navaja y vieira a moluscos.
- Tests: "mi novia es alérgica al marisco" no da `alergia_sin_identificar`; "es alérgica al marisco y al kiwi" sí.

**5. "Pedir otro plato".** En la comanda roja, después de "Aviso visto", un segundo botón junto a "Empezar a preparar". En el móvil: "Cocina te pide que elijas otro plato. Esta ronda no se preparará", con un botón para volver a la carta. Cambios en el contrato:
- Estado final nuevo `anulado`, con `PATCH {"estado": "anulado"}` desde `recibido` o `preparando`. Repetirlo devuelve 200.
- No aparece en cocina y **no cuenta** en el panel ni en la previsión: hay que cambiar la regla de 6.6.
- El móvil deja de consultar las rondas anuladas, igual que las servidas.
- Límite: anula la ronda entera, no un plato suelto. Basta para la demo.

**6. Recordar la alergia.** En la revisión, botón "Recordar para las próximas rondas" junto a las alergias detectadas. Las añade a "Mis alergias", que ya se guarda en el móvil. Que sea un toque y no automático, para que "sin queso" no se convierta en una alergia a la leche.

**7. Carta.** Con alérgenos marcados, cada plato que los tenga en ingredientes o trazas muestra "La ficha indica crustáceos". Los demás no llevan sello verde ni "apto".

## 7. El momento «wow» de la demo

El plan tiene media escena: la comanda roja. Le falta el final.

> La comanda entra en rojo. Cocina pulsa "Aviso visto" y después "Pedir otro plato". **El móvil de la clienta cambia solo: "Cocina te pide que elijas otro plato".** Elige el pollo asado y la segunda comanda entra normal, con la alergia a la vista. Silencio de dos segundos. "Ese arroz no ha salido de la cocina."

### Guion propuesto (3 minutos, duración supuesta)

| Tiempo | Escena |
|---|---|
| 0:00 | Dato de la encuesta mientras se escanea el QR |
| 0:10 | Arroz meloso de setas, nota, "Añadir" y "Revisar pedido": la nota se separa y aparece el fumet de gamba. Pulsar "Recordar para las próximas rondas" |
| 0:45 | "Enviar con aviso a cocina": comanda en rojo, la primera de la columna |
| 0:55 | **"Aviso visto" → "Pedir otro plato" → el móvil cambia solo** |
| 1:15 | Pollo asado con limón. Cocina lee "Alergias declaradas: crustáceos, moluscos. La ficha no las indica en estos platos" y empieza a prepararlo |
| 1:45 | Asistente: tarta del día → "No consta, pregunta en cocina" |
| 2:00 | Frase de los "bichos con pinzas": con IA, rojo; sin IA, ámbar. "Sin IA entiende menos, pero la nota nunca se pierde" |
| 2:30 | Panel: "Mesa 4 · Pollo asado con limón · **+7,31 €**". El arroz anulado no suma |
| 2:45 | Cierre con la frase del plan sobre las webs revisadas |

- **Sin clave de IA:** quitad la escena de 2:00 y decid que todo lo visto lo ha decidido el código.
- **Si vais justos en el ensayo:** quitad primero la comparación con `?ia=no`.
- No digáis que el pollo "es seguro": la ficha no lo indica y cocina lo sabe.

## 8. Preguntas incómodas

| Pregunta | Respuesta corta |
|---|---|
| ¿Y si vuestra app no detecta una alergia y alguien acaba en el hospital? | "Es una ayuda, no sustituye a preguntar. La nota literal llega siempre, lo no entendido va marcado y nunca decimos que un plato sea seguro." |
| Si lo hace un diccionario, ¿para qué queréis IA? | "Para las frases que nadie mete en una lista. La IA solo puede añadir alérgenos, nunca quitarlos." Solo si lo habéis enseñado |
| Qamarero ya manda notas a cocina y Comandia ya filtra alérgenos. ¿Qué aportáis? | "Cruzamos la nota con la ficha antes de enviarla y cocina tiene que confirmar el aviso. No lo hemos visto en las webs que hemos revisado." |
| ¿Quién garantiza que la ficha está bien? | "El restaurante. Si no está revisada, la app dice 'no consta'. Hoy no hay editor de fichas: sería lo siguiente." |
| ¿Cocina no acabará pulsando "Aviso visto" sin leer? | "Es un riesgo real. Por eso se ve el ingrediente exacto y se puede corregir un aviso falso. Habría que medirlo en un servicio real." |
| La alergia es un dato de salud. ¿Dónde acaba? | "Con el pedido, sin nombre. Con IA, la nota sale a un proveedor externo; por eso hoy usamos datos inventados y existe el modo sin IA. Para uso real haría falta una revisión legal." |
| ¿Puedo pedir desde casa por la mesa 4? | "Hoy sí. Lo siguiente es un código aleatorio por mesa." |
| ¿Lo habéis probado con un restaurante? | Decid la verdad. Si podéis, enseñadle la comanda roja a un cocinero antes de presentar y citadlo |

## 9. Veredicto

**CAMBIAR ANTES.** No hace falta otra idea ni rehacer el plan.

**Antes de `/construir`, aplicar en `docs/plan.md`** (unas 0,2 h de agente en total, estimado):
1. Mejora 5: estado `anulado` y botón "Pedir otro plato", con el guion nuevo.
2. Mejora 3: horas del seed en el pasado y comandas con aviso primero.
3. Mejora 4: menos falsas alarmas.
4. Mejora 6: recordar la alergia entre rondas.

**En paralelo, sin bloquear el código:** clave de IA, Railway y preguntar a la organización criterios, hora de entrega y si puntúa resolver los cinco problemas.

Con los cuatro cambios en el plan, **listo para construir**. Si el jueves a las 10:00 el núcleo no está desplegado, se cae P4, como ya dice el plan. La mejora 5 es parte del núcleo y no se recorta.

## Fuentes

Consulta rápida en un buscador (solo resúmenes): no hay un reparto de pesos estándar, y se repite que la demo funcione de principio a fin.
- [Unstop: criterios de evaluación](https://unstop.com/blog/hackathon-judging-criteria-for-hiring)
- [Reskilll: qué buscan los jurados](https://blogs.reskilll.com/what-hackathon-judges-look-for-complete-judging-criteria-breakdown-2026/)
- [Global Travel Hackathon: ejemplo de pesos](https://github.com/Global-Travel-Hackathon/Evaluation-Criteria)
