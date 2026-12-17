# Datos de la demo: «El Somarda»

Restaurante de **ficción** para la demo: un bar-restaurante de Zaragoza de bocadillos, tapas y cocina aragonesa. *Somarda* es una palabra aragonesa (persona callada y socarrona); una búsqueda rápida no encontró ningún bar o restaurante conocido de Zaragoza con ese nombre. Las ventas son inventadas y no corresponden a ningún negocio real.

- Código: `backend/src/demo.js` (aparte del seed de los tests, que no cambia).
- Se carga **sola** cuando el servidor arranca con una base sin carta (despliegue nuevo). Para recargarla a mano (por ejemplo, el día de la presentación, porque «hoy» es relativo): `cd backend && npm run demo`.
- Solo toca el restaurante `lacomanda` (el de la cuenta de prueba). Conserva la cuenta del dueño, los puestos con sus códigos y el secreto de los QR.
- El botón «Reiniciar demo» de Ajustes (`POST /api/dueno/demo/reiniciar`, solo en desarrollo/demo y para el dueño de la demo) llama a `cargarDemo()` y recarga El Somarda con las horas de hoy; conserva cuenta, puestos y QR.
- Ojo: la ruta antigua `POST /api/demo/reiniciar` (puesto de cocina) sigue llamando a `sembrar()` y vuelve a la carta antigua de 20 platos.

## Inspiración

La carta se inspira en el tipo de local de **La Antilla** (Zaragoza): bocatería clásica con bocadillos de pan crujiente, tapas, tortilla, raciones y platos como ternasco o entrecot, y muchas opciones sin gluten. No se encontró la carta publicada con precios, así que platos y precios se completan con la cocina típica de bar-restaurante de Zaragoza. No se copia ningún texto ni nombre de plato propio del restaurante.

Fuentes consultadas (información pública):
- Ficha de La Antilla en Gastroranking: https://gastroranking.es/r/la-antilla_41661/
- Ficha en Wanderlog: https://wanderlog.com/place/details/3640771/la-antilla
- Ruta de bocadillos de autor premiados (Planomato): https://planomato.com/es/zaragoza/n/ruta-bocadillos-autor-premiados

## Restaurante

- Nombre «El Somarda», color teja, lema «Bocadillos, tapas y cocina aragonesa».
- 20 mesas: Comedor 1-8, Terraza 9-14 y Barra 15-20. «Abrir la mesa al escanear el QR» activado.
- Menú del día a 14,50 € («Primero, segundo, pan, bebida y postre o café»): primeros Ensaladilla, Borrajas, Migas y Ensalada de tomate; segundos Pollo al chilindrón, Bacalao al ajoarriero, Carrilleras y Hamburguesa; postres Flan, Melocotón con vino y Tarta de queso.
- Agotado: Torrija caramelizada.

## Carta (33 platos)

| Categoría (destino) | Platos | Precios |
|---|---|---|
| Tapas y raciones (cocina) | 13: croquetas, bravas, huevos rotos, calamares, tortilla, gildas, longaniza de Graus, migas, borrajas, ensalada de tomate rosa, pimientos de Padrón, tabla de quesos aragoneses, ensaladilla | 4,50-13,00 € |
| Bocadillos (cocina) | 4: Paquito de ternasco, calamares, lomo con queso, Bocata Somarda (el de la casa, nuevo en septiembre) | 7,50-8,90 € |
| Platos (cocina) | 6: ternasco asado, entrecot, bacalao al ajoarriero, pollo al chilindrón, carrilleras al vino de Cariñena, hamburguesa | 13,50-22,00 € |
| Postres (cocina) | 4: melocotón con vino, tarta de queso, torrija, flan | 4,50-6,00 € |
| Bebidas (barra) | 6: caña, copa de garnacha, vermut de grifo, agua, refresco, café | 1,60-3,50 € |

Cada plato lleva coste (entre el 15 % y el 50 % del precio), descripción corta, ingredientes con sus alérgenos (de los 14 códigos) y trazas. **Ficha sin revisar** (el cliente ve «No consta, pregunta en cocina»): Migas de pastor y Tabla de quesos.

Fotos: 28 de 33 platos tienen foto real de Wikimedia Commons con licencia libre. Autores y licencias en `backend/demo/FOTOS.md`. Sin foto (se ve el dibujo): borrajas, ensalada de tomate, caña, agua y refresco.

## Histórico (210 días, del 20 de mayo a ayer)

Generado con semilla fija (sin `Math.random`): sale igual cada vez que se carga el mismo día.

- ~10 100 rondas en ~6 000 mesas cobradas; ~323 000 € de caja en total (70 % con tarjeta).
- **Semana:** lunes flojo (~800 €/día), viernes ~2 150 € y sábados ~2 500 €; domingos con vermut a mediodía.
- **Servicios:** menú del día de lunes a viernes a mediodía, vermut los fines de semana y festivos, cenas sobre todo de jueves a sábado.
- **Temporada:** terraza fuerte de junio a septiembre (ensalada de tomate y pimientos de Padrón suben); **agosto baja** (~1 200 €/día, Zaragoza se vacía); en otoño e invierno suben borrajas, migas y carrilleras; melocotón con vino de septiembre a noviembre.
- **Fiestas del Pilar** (9-18 de octubre): los mejores días del histórico (más de 3 000 €); octubre es el mejor mes (~59 000 €).
- **Tendencias que contar:** el Bocata Somarda entra en septiembre y ya es el bocadillo que más margen deja; la hamburguesa baja desde entonces. Cenas de empresa en diciembre de jueves a sábado.
- **Margen (últimos 28 días):** más margen total el Menú del día (mucho volumen, poco margen por menú), luego la caña y el ternasco; más margen por unidad, ternasco y entrecot (~9,50 €); el que menos deja, la ensalada de tomate (fuera de temporada).

## Hoy

Las horas de hoy son «ahora menos X minutos» (como el seed). Por eso conviene recargar la demo el mismo día que se presenta.
- 5 mesas cobradas (mesas 1, 6 y 10 con tarjeta; 3 y 16 en efectivo), con su sesión cerrada.
- 9 mesas abiertas con sesión y móviles unidos: comiendo (2, 8 y 11), en cocina (13 lleva 24 min y es la comanda más retrasada; 5 con entrecot «poco hecho»), lista para servir (9, terraza), recién pedidas (7 con dos menús del día; 18 solo barra).
- **Mesa 4:** croquetas con la nota «es celíaca» → comanda con aviso de alergia en cocina.
- **Mesa 11** ha pedido la cuenta (llamada pendiente).
