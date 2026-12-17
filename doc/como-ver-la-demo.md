# Cómo ver la demo

La demo es **El Somarda**, un bar-restaurante inventado de Zaragoza con 20 mesas, 33 platos y siete meses de ventas ficticias. Se carga sola al arrancar la aplicación.

## Antes de empezar

1. Hace falta Node 24. En una terminal, dentro de la carpeta `backend/`, ejecuta `npm install` y `npm run dev`. En otra terminal, dentro de `frontend/`, ejecuta lo mismo. Abre http://localhost:5173.
2. Usa estos accesos (solo existen en desarrollo):

| Quién | Dónde | Credencial |
|---|---|---|
| Dueño | `/entrar` | `tecnara.grupo04@gmail.com` / `1234` |
| Cocina | `/r/lacomanda/cocina` | código `cocina1234` |
| TPV (sala y barra) | `/r/lacomanda/tpv` | código `tpv1demo` |

3. Abre **dos pestañas**: una para el móvil del cliente y otra para cocina. Entra en cocina con su código y déjala abierta.

## Recorrido: una alergia que llega a cocina (5 minutos)

1. **Abrir la mesa 12.** Entra como dueño, ve a «Mesas y carta», pestaña «QR», y pulsa «Abrir la mesa 12». Es lo que haría el móvil de un cliente al escanear el QR. Responde «No, ninguna» a la pregunta de alergias.
2. **Pedir con una nota.** Abre «Croquetas caseras de jamón», escribe `sin cebolla, es alérgica al marisco`, pulsa «Añadir» y después «Revisar pedido».
   *Qué se ve:* «sin cebolla» queda como un cambio; «crustáceos» y «moluscos» salen en rojo como alergia, junto con lo que indica la ficha del plato (posibles trazas). El nombre «croquetas» no da ninguna pista: la ficha, sí.
3. **Recordar la alergia.** Pulsa «Recordar para las próximas rondas». «Mis alergias» pasa a 2.
4. **Enviar a cocina.** Pulsa «Enviar con aviso a cocina». En la pestaña de cocina, la comanda de la mesa 12 aparece en rojo y arriba. «Empezar a preparar» está desactivado.
   *Nota:* la mesa 4 ya trae una comanda con aviso desde el principio (una persona celíaca, aviso de gluten). Es otro ejemplo de lo mismo: localiza la de la mesa 12.
5. **Cocina pide otro plato.** En esa comanda pulsa «Aviso visto» y después «Pedir otro plato». En el móvil aparece: «Cocina te pide que elijas otro plato. Esta ronda no se preparará.» Esas croquetas no salen de la cocina.
6. **Volver a pedir.** Pulsa «Volver a la carta», añade «Pollo al chilindrón» **sin escribir nada** y envíalo. Cocina ve: «Alergias declaradas: crustáceos, moluscos. La ficha no las indica en estos platos.» La alergia se ha recordado sola. Pulsa «Empezar a preparar» y el móvil pasa a «En preparación».
7. **Preguntar al asistente.** En la carta, pregunta `¿Las migas llevan frutos secos?`. Responde «No consta, pregunta en cocina», porque la ficha de las migas no está revisada. Si el dato no está, no se lo inventa.
8. **Ver al dueño.** Ve a `/panel`. En «Hoy», la venta de la mesa 12 (pollo al chilindrón) aparece con **+9,18 €** de margen: 14,50 € sin IVA son 13,18 €, menos 4,00 € de coste. Las croquetas anuladas no cuentan.

## Más cosas que mirar

- **Panel:** margen por plato (puedes filtrar por día de la semana), gráficos de 28 días, «previsión de preparación» para mañana con mínimo y máximo, y un aviso «Queda poco» cuando un plato se acerca a lo previsto para hoy.
- **Chatbot del panel:** prueba `¿Qué producto me sale más rentable el martes?`. Las cifras las calcula el código; la IA solo entiende la pregunta y redacta.
- **TPV:** plano de mesas, abrir y cerrar mesa, cuenta con IVA y cobro. La mesa 11 tiene pendiente una llamada al camarero.
- **Sin IA:** si no hay clave configurada, todo lo anterior funciona igual. Solo cambian frases muy raras, que quedan en ámbar para que cocina las revise.
- **Reiniciar:** en «Ajustes» → «Restablecer datos» hay un botón para recargar El Somarda con las horas de hoy.
