# La Comanda · documentación

**La Comanda** es una aplicación web para bares y restaurantes. El cliente escanea el QR de su mesa, mira la carta con los alérgenos, pide desde el móvil y sigue su pedido. Si escribe una nota como «sin cebolla, es alérgica al marisco», la app separa el cambio de la alergia, la cruza con la ficha del plato y la manda a cocina marcada en rojo. El dueño ve en un panel qué platos dejan más margen y cuánto preparar mañana.

Se hizo para el **Reto 6, «Hostelería sin esperas»**. La idea central: **la IA entiende, el código decide**. La IA nunca dice que un plato sea seguro; eso lo decide siempre el código a partir de la ficha del plato.

## Qué leer, en este orden

| Quiero saber… | Leer |
|---|---|
| Qué problema resuelve y qué hace la aplicación | [el-problema-y-la-solucion.md](el-problema-y-la-solucion.md) |
| Cómo verla funcionando, paso a paso | [como-ver-la-demo.md](como-ver-la-demo.md) |
| Cómo está montada por dentro | [arquitectura.md](arquitectura.md) |
| Las rutas de la API, el modelo de datos y la seguridad | [backend/README.md](../backend/README.md) |
| Cómo se ve y por qué | [diseno.md](diseno.md) |

## Qué hay en esta carpeta

- Los cinco archivos de la tabla y este índice son la documentación.
- [pitch.md](pitch.md): guion de la presentación de 3 minutos, para el equipo.
- [plan.md](plan.md): plan técnico detallado con el contrato de la API. Es largo y de consulta; su guion de demo es el original, anterior a «El Somarda».
- [trabajo/](trabajo/): material de proceso (el reto tal como lo analizó el equipo, requisitos, investigación, ideas, evaluación del jurado, planes de seguimiento y los datos detallados de la demo). No hace falta para entender el producto.
- [platos/](platos/) y [evidencia/](evidencia/): dibujos de los platos y capturas de la verificación con IA.
- [La-Comanda-documentacion.pdf](La-Comanda-documentacion.pdf): este índice y los tres primeros documentos de la tabla en un solo PDF. Se regenera con `npm run doc:pdf` desde la raíz.
