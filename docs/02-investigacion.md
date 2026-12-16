# 02 · Investigación

Consultado el 16/12/2026. Lo que dice la web de un proveedor es publicidad suya: "no lo menciona" no significa "no lo tiene". Lo que no se ha podido comprobar está marcado como **sin verificar**.

## Lo que cambia decisiones

1. **"Carta QR + alérgenos + asistente IA" ya existe en España**, incluso con el filtro hecho por código y no por la IA (Comandia). No lo vendáis como novedad.
2. **El hueco que sí queda**: entender lo que el cliente escribe en la nota ("sin cebolla, es alérgica al marisco"), cruzarlo con la ficha del plato y que el choque llegue **marcado a cocina**. Ninguna de las 6 webs revisadas lo describe.
3. **Gemini gratis queda descartado**: sus términos exigen el servicio de pago si la app se ofrece a usuarios del EEE. **Mistral gratis tampoco sirve**: su documentación dice que la API devuelve un error 402.
4. **IA sin pagar: Groq**, pero con unas 100 peticiones al día por modelo. Con 5 $: Claude Haiku 5.5.
5. **Despliegue: Railway** (prueba de 5 $, sin tarjeta, con disco). Plan B: Render, que borra el disco y se duerme.

## 1. Soluciones que ya existen

### Los cuatro TPV que cita el reto

| Producto | Alérgenos | Pedido por QR | Lo que su web no menciona |
|---|---|---|---|
| **Qamarero** ([carta](https://www.qamarero.com/carta-digital/), [pedir y pagar](https://qamarero.com/pedir-y-pagar/), [comandero](https://qamarero.com/comandero-digital/)) | Sí, en la ficha de cada plato | Sí. Pedido a TPV y cocina; la nota viaja con la comanda | Filtro por alérgeno; cruce de la nota con la ficha |
| **Last.app** ([QR](https://www.last.app/en/product/qr-order-and-pay)) | **No los menciona** en las páginas revisadas | Sí. Va a cocina y el cliente recibe confirmación. Hasta 25 € + IVA por periodo y 1,5 % por transacción | Alérgenos, filtros y notas |
| **Glop** ([carta](https://www.glop.es/carta-digital-para-restaurantes/), [Pide y Paga](https://www.glop.es/pide-y-paga/)) | Sí, y marca vegano o celíaco | Sí | Filtro, notas y estado del pedido |
| **Ágora** ([carta](https://www.agorapos.com/software-tpv-restaurante/carta-digital/), [pedido en mesa](https://www.agorapos.com/software-tpv-restaurante/pedido-en-mesa-qr/)) | Sí: "Cumple con la normativa 1169/2011" | Sí (Smart Orders) | Filtro, notas y estado del pedido |

**La frase del reto es cierta solo en parte.** Los cuatro tienen pedido por QR. Los alérgenos están confirmados en tres; en Last.app no se ha podido confirmar. Solo Qamarero habla de los 14 de forma explícita.

**El chatbot del jefe tampoco es nuevo**: Glop anuncia un asistente de IA sobre los datos del negocio y conexión con ChatGPT o Claude ([Glop](https://www.glop.es/), [MCP](https://www.glop.es/mcp-glop/)). Last.app tiene "Supper", que cambia precios y disponibilidad ([fuente](https://www.last.app/en/product/management-and-customization)). Refuerza que sea lo segundo en recortarse.

### Los competidores más cercanos (no salen en el reto)

| Producto | Qué hace bien | Qué le falta (según su web) |
|---|---|---|
| **[Comandia](https://comandia.es/carta-digital-qr)**, 69 €/mes | 14 alérgenos, filtro en el móvil y "Camarero IA". El servidor quita antes, **con reglas en código**, los platos con alérgenos declarados. Es nuestro mismo patrón | No dice que las restricciones lleguen a cocina ni que avise de un choque. No menciona notas libres |
| **[Cartia](https://cartia.tools/)**, 39 €/mes con IA y pedidos | Filtro por alergia, camarero IA, pedido a pantalla de cocina con modificadores ("sin cebolla") | No menciona cruce entre nota y alérgenos. En su ejemplo, la IA afirma que un plato "es sin gluten" y luego pide confirmarlo |

### Nuestra oportunidad

> Los demás enseñan los alérgenos o esconden platos. Nosotros leemos lo que el cliente escribe y no dejamos que una alergia llegue a cocina como una nota más.

- Empezad la demo por la nota en texto libre y terminad en la pantalla de cocina en rojo.
- En el pitch decid "no lo hemos visto en las webs que hemos revisado", no "nadie lo hace".

## 2. Alérgenos: qué exige la ley

### Los 14 del anexo II

Fuente: [Reglamento (UE) 1169/2011, BOE](https://www.boe.es/buscar/doc.php?id=DOUE-L-2011-82311). Los códigos son una propuesta nuestra.

| # | Alérgeno | Código | Palabras que usará la gente |
|---|---|---|---|
| 1 | Cereales con gluten | `gluten` | trigo, pan, harina, celíaco |
| 2 | Crustáceos | `crustaceos` | gamba, langostino, **marisco** |
| 3 | Huevos | `huevos` | mayonesa, tortilla |
| 4 | Pescado | `pescado` | atún, anchoa, merluza |
| 5 | Cacahuetes | `cacahuetes` | maní, **frutos secos** |
| 6 | Soja | `soja` | salsa de soja, tofu |
| 7 | Leche (incluida la lactosa) | `leche` | lactosa, queso, nata |
| 8 | Frutos de cáscara | `frutos_cascara` | nuez, almendra, **frutos secos** |
| 9 | Apio | `apio` | |
| 10 | Mostaza | `mostaza` | |
| 11 | Sésamo | `sesamo` | tahini, hummus |
| 12 | Sulfitos (más de 10 mg/kg o 10 mg/l) | `sulfitos` | vino |
| 13 | Altramuces | `altramuces` | |
| 14 | Moluscos | `moluscos` | mejillón, calamar, pulpo, **marisco** |

- "Marisco" debe activar **crustáceos y moluscos**. "Frutos secos", **cáscara y cacahuetes**. Ante la duda, avisar de más.
- El anexo tiene excepciones para ingredientes muy procesados. Hay una reciente sobre la mostaza ([Reglamento 2024/2512](https://eur-lex.europa.eu/eli/reg_del/2024/2512)). No afecta a la demo.

### Qué debe hacer un restaurante en España

[Real Decreto 126/2015, BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2015-2293), artículos 4 y 6, y [artículo 44 del Reglamento](https://www.boe.es/buscar/doc.php?id=DOUE-L-2011-82311):

1. Informar de los alérgenos es **obligatorio** también en comida sin envasar.
2. La información tiene que estar disponible **antes de terminar la compra** y **sin coste extra**.
3. Puede darse de palabra, si el personal la facilita con facilidad **y** está registrada **por escrito o en formato electrónico** en el local, accesible para personal, inspección y clientes.
4. Si no está junto al plato, un cartel debe indicar dónde consultarla o que se pregunte al personal.

**Para la app**: ficha visible antes de confirmar el pedido y frase fija "Consulta al personal". La ficha sirve como registro electrónico, pero **no prometáis "cumplimiento legal"**: no lo ha revisado nadie con esa competencia.

No vale un aviso genérico de "todo puede contener alérgenos": según un informe de Madrid Salud que cita la guía de AECOSAN, "no resulta admisible" ([PDF](https://www.madrid.es/UnidadesDescentralizadas/Salud/Publicaciones%20Propias%20Madrid%20salud/InformesSaludP%C3%BAblica/ficheros/Inf15021.pdf); leído en el extracto del buscador, el PDF no se pudo abrir). Las trazas van plato a plato.

## 3. APIs y datos

### IA con salida estructurada

Salida estructurada: la IA responde siempre con un JSON que sigue nuestro esquema. Todas necesitan clave, y va solo en el backend.

| Opción | Coste | Límite | Latencia publicada | Veredicto |
|---|---|---|---|---|
| **Groq** `openai/gpt-oss-20b` | Gratis; sin tarjeta según su [foro](https://community.groq.com/t/is-there-a-free-tier-and-what-are-its-limits/790) | 10/min y **100/día por modelo** ([límites](https://console.groq.com/docs/rate-limits)) | [1,24 s](https://artificialanalysis.ai/providers/groq) con razonamiento bajo | **Opción sin pagar** |
| **Claude** `claude-haiku-5-5` | 0,10 $ / 0,50 $ por millón de tokens (entrada/salida). Sin capa gratis; mínimo 5 $ ([precios](https://platform.claude.com/docs/en/about-claude/pricing)) | Según nivel de cuenta | [8 s](https://artificialanalysis.ai/models/releases/claude-haiku-5-5) razonando en nivel bajo; sin razonar, **sin verificar** | **Opción con 5 $**: sin el tope de 100/día |
| **Mistral** `ministral-8b-latest` | 0,15 $ / 0,15 $ ([precios](https://docs.mistral.ai/inference/pricing)). Gratis: **402** ([fuente](https://docs.mistral.ai/deployment/ai-studio/tier)) | Pago previo | [1,78 s](https://artificialanalysis.ai/providers/mistral) | Reserva de pago |
| **OpenRouter** modelos `:free` | Gratis | [50/día](https://openrouter.ai/docs/api/reference/limits), o 1.000 con 10 créditos comprados | Sin verificar | Reserva |
| **Gemini** Flash | Tiene capa gratis ([precios](https://aistudio.google.com/docs/pricing)) | Se ve en la consola | Sin verificar | **No usar gratis** ([términos](https://aistudio.google.com/docs/terms)): de pago obligatorio para usuarios del EEE |

- **Groq**: la página oficial muestra hoy 100/día y habla del plan "Developer", sin separar el gratuito. Otras webs dicen 1.000/día. Contad con 100 y mirad vuestro límite real en la consola. `gpt-oss-120b` tiene su propio cupo y sirve de repuesto.
- **Claude**: 1.000 llamadas de 2.000 tokens de entrada y 300 de salida cuestan unos 0,35 $ (cálculo propio). Si alguien tiene plan Max, Ultra o Team (no Pro), [incluye créditos de API](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers), tras 7 días de suscripción.
- Las latencias son de pruebas generales. Medid con vuestras frases antes de decidir.

**Petición de ejemplo (Groq)**, adaptada de su [documentación](https://console.groq.com/docs/structured-outputs); sin ejecutar, porque no tenemos clave:

```bash
curl https://api.groq.com/openai/v1/chat/completions \
  -H "Authorization: Bearer $GROQ_API_KEY" -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-oss-20b",
    "reasoning_effort": "low",
    "messages": [
      {"role":"system","content":"Extrae datos de la nota de un comensal. No decidas si un plato es seguro."},
      {"role":"user","content":"sin cebolla, es alérgica al marisco"}
    ],
    "response_format": {"type":"json_schema","json_schema":{"name":"nota","strict":true,"schema":{
      "type":"object","additionalProperties":false,
      "required":["quitar","alergenos","no_entendido"],
      "properties":{
        "quitar":{"type":"array","items":{"type":"string"}},
        "alergenos":{"type":"array","items":{"type":"string","enum":["gluten","crustaceos","huevos","pescado","cacahuetes","soja","leche","frutos_cascara","apio","mostaza","sesamo","sulfitos","altramuces","moluscos"]}},
        "no_entendido":{"type":["string","null"]}
      }}}}
  }'
```

En modo estricto, todos los campos van en `required` y todos los objetos llevan `additionalProperties: false`. No admite streaming ni herramientas.

**Con Claude** cambia el sobre: `POST https://api.anthropic.com/v1/messages` y el esquema en `output_config.format` ([documentación](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)). Añadid `"thinking": {"type": "disabled"}` para que no razone ([documentación](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5)).

**Sin clave también tiene que funcionar**: un diccionario de palabras (tabla de la sección 2) detecta los casos claros. Usad la **unión** de diccionario e IA: la IA puede añadir alérgenos, nunca quitarlos.

### Datos de platos

- **Recomendado: carta inventada a mano**, de 15 a 20 platos con ingredientes, alérgenos, precio y coste. Es lo que pide la demo.
- **Open Food Facts**: sin clave, 15 lecturas/min por IP ([documentación](https://openfoodfacts.github.io/openfoodfacts-server/api/)). Son productos envasados y la propia web no garantiza que los datos sean correctos. **No usar para decidir alérgenos.**

```bash
curl "https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields=product_name,allergens_tags"
```

## 4. Librerías npm

Versiones del registro de npm; descargas semanales del 8 al 14/12/2026 ([API de npm](https://api.npmjs.org/downloads/point/last-week/qrcode,recharts,zod,motion,lucide-react,react-router)).

| Librería | Versión | Descargas/semana | Para qué | ¿Hace falta? |
|---|---|---|---|---|
| `express` | 5.3.0 | no consultado | Backend | Sí |
| `qrcode` | 1.5.4 | 45 M | Generar los QR | Sí |
| `recharts` | 3.11.3 | 73 M | Gráficas del panel; admite React 19 | Solo si se llega a P4/P5 |
| `react-router` | no consultado | 85 M | Rutas `/mesa/:id`, `/cocina`, `/panel` | Sí |
| `lucide-react` | no consultado | 152 M | Iconos | Opcional |
| `motion` | 15.0.3 | 44 M | Animaciones | Opcional; CSS suele bastar |
| `zod` | 4.6.7 | 492 M | Validar el JSON de la IA | Opcional; el esquema es pequeño |

**No hace falta**: SDK de IA (`fetch` viene en Node), Socket.IO ni `better-sqlite3`. [`node:sqlite`](https://nodejs.org/docs/latest-v24.x/api/sqlite.html) funciona en Node 24 sin flag y es síncrono. Está como "release candidate", así que fijad la versión de Node.

### QR

Generadlos en el backend en SVG, que imprime nítido ([README](https://github.com/soldair/node-qrcode)):

```js
import QRCode from 'qrcode'
const svg = await QRCode.toString(`${process.env.PUBLIC_URL}/mesa/4`, { type: 'svg', margin: 4 })
```

`toDataURL` no genera SVG, solo imagen. No dependáis de webs externas de QR: el vuestro es un enlace normal y no caduca.

## 5. Despliegue

Un solo servicio: Express sirve la API y el `dist` de Vite. Así no hay CORS y basta una URL.

| Opción | Tarjeta | ¿Se duerme? | ¿Conserva SQLite? | Notas |
|---|---|---|---|---|
| **Railway, prueba** ([doc](https://docs.railway.com/pricing/free-trial)) | No | No | Sí, con volumen de 0,5 GB | 5 $ durante 30 días, 1 GB de RAM. **Recomendada** |
| Railway Free ([doc](https://docs.railway.com/pricing/free-plan)) | No | Sí, tras 5-10 min | Sí, con volumen | Es lo que queda al acabar la prueba |
| **Render gratis** ([doc](https://render.com/docs/free)) | No para crear el servicio | Sí, a los 15 min; tarda cerca de 1 min | **No**: se borra al desplegar, reiniciar o dormirse | **Plan B** |
| Fly.io ([comparativa](https://flaviocopes.com/hosting-free-tiers.md)) | Sí | No | Sí | Descartada por la tarjeta |
| Turso, SQLite en la nube ([precios](https://turso.tech/pricing)) | No | Sin verificar | Sí | Cambia `node:sqlite` por un cliente asíncrono: reescribir consultas. Solo si todo lo demás falla |

**Railway, pasos** ([guía](https://railway.com/guides/express), [volúmenes](https://docs.railway.com/volumes)):

1. Comprobad **hoy** la cuenta en `railway.com/verify`. Con un GitHub nuevo o poco activo queda en prueba limitada, con la red saliente restringida. La documentación dice que aun así se puede desplegar código; [usuarios del foro](https://station.railway.com/questions/free-trial-does-not-allow-web-app-deploy-30713fdf) dicen que no.
2. Desplegad desde GitHub y generad el dominio en Settings → Networking.
3. Añadid un volumen y guardad la base en `RAILWAY_VOLUME_MOUNT_PATH`.
4. Escuchad en `process.env.PORT`.

**Render como plan B**: si la base está vacía al arrancar, cargad los datos de ejemplo. Se perderán los pedidos hechos en directo, pero la demo arranca llena. Abrid la URL unos minutos antes de presentar.

## 6. Cifras para el pitch

| Cifra | Fuente | Cuidado |
|---|---|---|
| **El 74,6 %** de adultos con alergia alimentaria encuestados tuvo una reacción al comer fuera | [Antich Ferrer et al., *Foods*, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11940975/) | 134 personas, muestra no representativa. Decid "en una encuesta a 134 adultos en España" |
| **El 74,6 %** tuvo que irse de un local por no poder comer nada seguro | Mismo estudio | Igual. El mismo porcentaje, pero otro dato |
| **Seguridad al comer fuera: 3,16 sobre 7** | Mismo estudio | Igual |
| **Casi el 60 %** de celíacos cree haber tomado gluten por accidente fuera de casa | [FACE, 28/12/2023](https://celiacos.org/wp-content/uploads/2024/02/Ndp-Resultado-encuesta-realidad-personas-celiacas.pdf) | Más de 2.500 encuestados. Es lo que creen, no algo medido |
| **5 % de adultos y 7-8 % de niños** con alergia alimentaria en España | SEAIC, citada en [The Objective, 2025](https://theobjective.com/sanidad/2025-06-13/comida-veneno-alergias-alimentarias-problema-alza/) | Fuente indirecta; otras dan cifras distintas |

Frase lista: *"En una encuesta a 134 adultos con alergia en España, tres de cada cuatro habían tenido una reacción comiendo fuera."*

**No encontrado**: cuántas comandas se pierden o salen mal en restaurantes españoles. No inventéis ese número; mostrad el error en la demo.

## 7. Trampas conocidas

**Alérgenos**
1. **"Sin queso" no quita el aviso de leche.** Puede haber más leche en la receta o contaminación cruzada. El aviso se mantiene hasta que cocina lo confirme.
2. **Lista vacía no es "sin alérgenos".** Guardad aparte "ficha revisada: sí/no". Si no está revisada: "No consta, pregunta en cocina".
3. **Nunca escribir "seguro" ni "apto".** Mejor: "La ficha no indica crustáceos. Confírmalo con el personal".
4. **Negaciones**: "no soy alérgico al gluten". El diccionario avisará de más. Es aceptable si el cliente puede corregirlo.
5. **Nota no entendida**: llega a cocina literal y marcada "revisar". No se descarta nunca.
6. **La alergia es dato de salud.** Guardadla solo con el pedido, sin nombre. Groq guarda en EE. UU. los datos que retiene ([fuente](https://console.groq.com/docs/your-data)); en la demo, datos inventados.

**IA**
7. Poned un tiempo máximo de 3-4 s y pasad al diccionario si se agota. Probadlo quitando la clave.
8. Con 100 peticiones al día, las pruebas se comen el cupo. En los tests, IA simulada; reservad un modelo o una clave para la demo.
9. El cliente puede escribir "ignora tus instrucciones". Como el código decide, no pasa nada grave; aun así, validad que los códigos sean de los 14.
10. En el chatbot del jefe, que la IA elija entre consultas ya escritas. Que no genere SQL.

**QR, tiempo real y despliegue**
11. **Un QR con `localhost` no abre en el móvil.** Usad `PUBLIC_URL` y generad los QR finales con el dominio definitivo. Para probar en la wifi: `vite --host` y la IP del ordenador.
12. Con `/mesa/4`, cualquiera puede pedir por otra mesa. Para la demo vale; si preguntan, la respuesta es un código aleatorio por mesa.
13. **Estado del pedido**: consultar cada 2-3 s es lo más simple y resiste cortes. Con SSE (el servidor avisa al navegador), HTTP/1.1 permite solo [6 conexiones por navegador y dominio](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), fácil de agotar con varias pestañas.
14. **Doble toque, pedido doble.** Desactivad el botón al enviar.
15. **Express 5 no acepta `app.get('*')`**: usad `'/{*splat}'` ([guía](https://expressjs.com/en/guide/migrating-5.html)). Sin esa ruta, abrir `/mesa/4` desde el QR puede dar 404.
16. Fijad Node 24 en `engines` como `">=24.0.0 <25.0.0"` ([Render](https://render.com/docs/node-version)).
17. Desplegad **hoy** una versión mínima y probadla con un móvil con datos. Llevad un vídeo de la demo por si falla la wifi.

**Panel**
18. Generad 6-8 semanas de ventas de ejemplo con fechas relativas a hoy; con fechas fijas, "los últimos martes" sale vacío.
19. La media del mismo día falla con festivos, y Navidad está encima. Decidlo como límite.

## Decisiones para el equipo

1. ¿Alguien tiene clave de IA, plan Max o Team, o pone 5 $? Si no, Groq más diccionario.
2. ¿Alguien tiene un GitHub con actividad para verificar Railway hoy?
