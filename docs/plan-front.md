# Plan del front · La nota que no se pierde

> Extraído de `docs/plan.md` (16/12/2026). **Manda `plan.md`**: si algo cambia, se cambia allí primero.
> Aquí solo está lo que afecta al frontend (`frontend/`, React + Vite + Tailwind v4).

## 1. Decisiones pendientes que cambian el front

| # | Propuesta | Qué cambia en el front si se dice que no |
|---|---|---|
| 2 | Un choque no bloquea: avisa, pide confirmación y llega marcado | Desaparecen la comanda roja y "Pedir otro plato" |
| 3 | El cliente puede marcar alérgenos en una lista fija | Sin HojaAlergias ni "Mis alergias" |
| 4 | Sin choque: "la ficha no indica X", nunca "seguro". Sin revisar: "No consta, pregunta en cocina" | — (no recomendado decir que no) |
| 5 | Comanda con aviso bloqueada hasta "Aviso visto" | Sin botón "Aviso visto"; el aviso sigue rojo |
| 8 | Cocina y panel con clave (`CLAVE_PERSONAL`) | Sin PuertaClave |
| 11 | La alergia de la nota se recuerda con **un toque** | Se recordaría sola, sin botón |
| 12 | "Pedir otro plato" solo en comandas **rojas** con aviso visto; anula la ronda entera | Si se quiere en ámbar, solo cambia la condición del botón |

## 2. Qué tiene que verse en la demo (3 min)

**Preparación:** `/mesa/4` en ventana estrecha junto a `/cocina`; clave puesta en `/cocina` y en otra pestaña con `/panel` (se guarda por pestaña, no cerrarlas); "Reiniciar demo"; "Mis alergias" vacía en mesas 4 y 5. Solo con clave de IA: `/mesa/5` y `/mesa/5?ia=no` con el Arroz y la nota `a mi hija los bichos con pinzas y antenas la mandan al hospital`, parado antes de "Revisar pedido".

| Tiempo | Qué se hace | Qué tiene que verse |
|---|---|---|
| 0:00 | Escanear el QR de la mesa 4 | La carta |
| 0:10 | **Arroz meloso de setas**, nota `sin cebolla, es alérgica al marisco`, "Añadir", "Revisar pedido", luego "Recordar para las próximas rondas" | Etiqueta neutra "sin cebolla", etiquetas rojas "crustáceos" y "moluscos". "La ficha indica crustáceos: fumet de gamba." "Mis alergias" pasa a 2 |
| 0:45 | "Enviar con aviso a cocina" | Comanda roja, **la primera de la columna**. "Empezar a preparar" desactivado |
| 0:55 | Cocina: "Aviso visto", esperar al móvil, "Pedir otro plato" | Móvil: "Cocina ha visto tu aviso de crustáceos" y luego "Cocina te pide que elijas otro plato. Esta ronda no se preparará." La comanda desaparece de cocina |
| 1:15 | "Volver a la carta", **Pollo asado con limón** sin nota, enviar. Cocina: "Empezar a preparar" | Comanda normal con "Alergias declaradas: crustáceos, moluscos. La ficha no las indica en estos platos". Móvil: "En preparación" |
| 1:45 | Asistente: `¿La tarta del día lleva frutos secos?` | "No consta, pregunta en cocina." |
| 2:00 | (Solo con clave) "Revisar pedido" en las dos pestañas de la mesa 5 | Con IA: "crustáceos · Lo ha entendido la IA" y aviso rojo. Con `?ia=no`: etiqueta "Modo sin IA" y nota en ámbar |
| 2:30 | Pestaña `/panel` | "Mesa 4 · Pollo asado con limón · **+7,31 €**" en Hoy. El arroz anulado no aparece |

## 3. Funcionalidades por etapa (solo front)

**Etapa 1 · Núcleo (no se recorta)**

| # | Funcionalidad |
|---|---|
| F1 | Página `/` con los QR de las 15 mesas, imprimibles |
| F2 | Carta por categorías con los alérgenos de cada plato |
| F3 | Ficha con ingredientes, alérgenos, trazas y "ficha revisada: sí/no" |
| F4 | Lista fija de los 14 alérgenos para marcar |
| F5 | Asistente de alérgenos |
| F6 | Pedido con cantidad y nota por plato, en varias rondas |
| F7 | Revisión: modificaciones, alergias detectadas, choques y corrección |
| F8 | Cocina: tres columnas, comandas con aviso en rojo y primero, "Aviso visto" |
| F9 | Estado del pedido en el móvil, actualizado solo |
| F10 | Modo sin IA con `?ia=no` (etiqueta "Modo sin IA") |
| F11 | Clave para cocina y panel |
| F12 | "Reiniciar demo" en `/cocina`, con confirmación |
| F17 | "Pedir otro plato" en cocina y su mensaje en el móvil |
| F18 | "Recordar para las próximas rondas" |

**Etapa 2 · Panel:** F13 platos por margen; F14 bloque "Hoy" con las últimas ventas.
**Etapa 3 · Chatbot del jefe** (F15). **Etapa 4 · Previsión** (F16, la primera que se recorta).

**Si sobra tiempo (front):** señalar en la carta los platos con un alérgeno marcado ("La ficha indica crustáceos" / "posibles trazas de crustáceos", sin sello verde ni "apto"); sonido en cocina al entrar una comanda con aviso.

**Fuera:** pagos, reservas, cuentas de usuario, idiomas, editor de carta.

## 4. Pantallas

| Ruta | Para quién | Qué muestra |
|---|---|---|
| `/` | Equipo | QR de las 15 mesas, imprimibles, y enlaces a cocina y panel |
| `/mesa/:n` | Cliente, móvil | Carta, ficha, revisión, estado y asistente |
| `/cocina` | Cocina, pantalla grande | Columnas Recibido, Preparando, Listo. "Reiniciar demo" con confirmación |
| `/panel` *(etapa 2)* | Dueño | Hoy, rentabilidad, chatbot y previsión |

Mesa fuera de 1-15: "Esta mesa no existe. Pide ayuda al personal".

### Componentes de `/mesa/:n`

- **Cabecera**: "Mesa 4", botón "Mis alergias" con las marcadas siempre a la vista y etiqueta "Modo sin IA" si toca.
- **HojaAlergias**: los 14 alérgenos como casillas. Se aplican a toda la ronda.
- **ListaPlatos**: por categoría; nombre, precio y alérgenos. Ficha sin revisar: "No consta, pregunta en cocina". Revisada sin alérgenos: "La ficha no indica ninguno de los 14".
- **HojaPlato**: ingredientes, alérgenos, trazas, cantidad, nota (200 caracteres) y "Añadir". Frase fija: "Consulta al personal si tienes alguna alergia".
- **BarraPedido**: número de platos, total y "Revisar pedido".
- **Revision**: ver boceto.
- **EstadoPedido**: una tarjeta por ronda de este móvil.
- **Asistente**: pregunta, respuesta y tres ejemplos para pulsar.
- **Pie**: "Demo con datos inventados. No escribas datos personales reales."

**EstadoPedido:**

| `estado` | Qué muestra la tarjeta |
|---|---|
| `recibido`, `preparando`, `listo`, `servido` | Etapas: Recibido → En preparación → Listo → Servido. Con `aviso_visto_en`: "Cocina ha visto tu aviso de X" (o "Cocina ha visto tu aviso" si no hay alérgeno identificado) |
| `anulado` | En lugar de las etapas: "Cocina te pide que elijas otro plato. Esta ronda no se preparará." y botón "Volver a la carta" |

"Volver a la carta" abre la carta con el pedido vacío y "Mis alergias" como estaba. La tarjeta anulada no se borra.

### Boceto (revisión en el móvil y cocina)

```
MÓVIL · /mesa/4                          COCINA · /cocina
+----------------------------------+    +--------------------+-----------+---------+
| Mesa 4        [Mis alergias: 0]  |    | RECIBIDO           | PREPARANDO| LISTO   |
|----------------------------------|    |--------------------|-----------|---------|
| Revisa tu pedido                 |    | ## ROJO ########## | Mesa 7    | Mesa 2  |
|                                  |    | # Mesa 4     13:42 | Entrecot  | Caña x2 |
| 1 x Arroz meloso de setas  15,00 |    | # AVISO DE ALERGIA | poco hecho|         |
| "sin cebolla, es alérgica al     |    | # Crustáceos:      | [Listo]   |[Servido]|
|  [marisco]"                      |    | #  fumet de gamba  |           |         |
|                                  |    | #                  |           |         |
| Cambios:   ( sin cebolla )       |    | # 1 x Arroz meloso |           |         |
| Alergias:  [! crustáceos]        |    | #  > sin cebolla   |           |         |
|            [! moluscos  ]        |    | #  Nota: "sin ..." |           |         |
|            No es una alergia     |    | # [ AVISO VISTO ]  |           |         |
| [ Recordar para las próximas     |    | # (Preparar: no)   |           |         |
|   rondas ]                       |    | ################## |           |         |
| ## ROJO ######################## |    |                    |           |         |
| # La ficha indica crustáceos:  # |    | Mesa 11      13:40 |           |         |
| # fumet de gamba               # |    | Hamburguesa        |           |         |
| ################################ |    | [Empezar a         |           |         |
| [ Cambiar de plato ]             |    |  preparar]         |           |         |
| [ Enviar con aviso a cocina ]    |    |                    |           |         |
+----------------------------------+    +--------------------+-----------+---------+

DESPUÉS DE "AVISO VISTO" (sigue en rojo)     DESPUÉS DE "PEDIR OTRO PLATO"
+--------------------------------+           +----------------------------------+
| # Mesa 4                 13:42 |           | Mesa 4        [Mis alergias: 2]  |
| # AVISO DE ALERGIA             |           | Tu ronda: Arroz meloso de setas  |
| # Crustáceos: fumet de gamba   |           | Cocina te pide que elijas otro   |
| # Aviso visto a las 13:43      |           | plato. Esta ronda no se          |
| # [ Empezar a preparar ]       |           | preparará.                       |
| # [ Pedir otro plato ]         |           | [ Volver a la carta ]            |
+--------------------------------+           +----------------------------------+
```

### Botones de cada comanda en cocina

Son los únicos. Dependen solo de `estado`, `requiere_aviso` y `aviso_visto_en`.

| `estado` | `requiere_aviso` | Aviso visto | Botones |
|---|---|---|---|
| `recibido` | `false` | — | "Empezar a preparar" |
| `recibido` | `true` | No | "Aviso visto" y "Empezar a preparar" **desactivado**. Sin "Pedir otro plato" |
| `recibido` | `true` | Sí | "Empezar a preparar" y "Pedir otro plato" |
| `preparando` | `false` | — | "Listo" |
| `preparando` | `true` | Sí | "Listo" y "Pedir otro plato" |
| `listo` | Cualquiera | — | "Servido" |
| `servido`, `anulado` | Cualquiera | — | No aparece en cocina |

- Al marcar el aviso, el botón se sustituye por el texto "Aviso visto a las 13:43". La comanda **sigue en rojo** en todas las columnas.
- "Pedir otro plato" actúa al primer toque, sin confirmación, y anula la ronda entera.
- Se respeta el orden que envía la API dentro de cada columna.

### Reglas de interfaz

- **Rojo**: bloque de aviso y comanda, solo si `requiere_aviso` es `true`; también las etiquetas de alergia detectada. Siempre con texto e icono, no solo color.
- **Ámbar**: línea con `revisar: true`, en la revisión y en cocina. Muestra la nota literal, lo no entendido y las correcciones ("El cliente dice que no es alergia: gluten"). En la revisión, si hay `sin_entender`: "No hemos entendido toda la nota. Llegará a cocina tal cual, para revisar". Una comanda roja puede tener líneas ámbar.
- La nota literal se ve siempre en cocina. Alergias sin choque: "Alergias declaradas: X. La ficha no las indica en estos platos", con los nombres de `alergenos_activos`.
- Detección con `origen: "ia"`: su etiqueta añade "Lo ha entendido la IA".
- "No es una alergia" junto a cada detección de la nota. Si el alérgeno está en `alergenos_marcados`, en su lugar pone "Marcado en tu lista".
- `requiere_aviso: true` → botón "Enviar con aviso a cocina" y manda `acepta_avisos: true`. Si no → "Enviar pedido" y `false`.
- **El front no calcula choques**: pinta lo que devuelve la API.
- Los botones se desactivan mientras se envía.
- Consulta automática: estado cada 2,5 s, cocina cada 2 s, panel cada 3 s. Al abrir, el móvil pide una vez todas sus rondas; después **deja de consultar las `servido` y `anulado`**. Si falla una consulta, se mantiene lo último y se avisa "Sin conexión, reintentando".
- El móvil guarda en `localStorage`, clave `comanda:mesa:<n>`, `{fecha, codigos, alergenos}` (`alergenos` = "Mis alergias"). Si la fecha no es hoy, se borra. Si un código da 404, se quita de la lista.
- `/cocina` y `/panel` piden la clave, la guardan en `sessionStorage` (una por pestaña) y la vuelven a pedir si reciben 401.
- Textos prohibidos en cualquier pantalla: "seguro", "segura", "apto", "apta".

### "Recordar para las próximas rondas" (solo front, sin ruta nueva)

1. Aparece en la revisión si hay alguna detección sin corregir que no esté ya en "Mis alergias".
2. Al pulsarlo, añade esas detecciones a "Mis alergias" y lo guarda en el móvil. El botón se sustituye por "Recordadas en este móvil: crustáceos, moluscos".
3. No crea otro borrador: en la ronda actual ya están activas. En la siguiente viajan en `alergenos_marcados`.
4. Si después se pulsa "No es una alergia" y el Pedido devuelto ya no tiene ese código en `alergenos_activos`, se quita también de "Mis alergias".
5. Si durante la revisión se cambia "Mis alergias" a mano, se crea otro borrador con la lista nueva.
6. Solo para los 14 alérgenos. Con un aviso `alergia_sin_identificar`: "Esta alergia no se puede recordar. Escríbela en cada ronda".

### `/panel`

Bloques **Hoy** (pedidos, ventas, margen y últimas 5 ventas), **Rentabilidad** (barras en CSS, filtro por día de la semana, orden por margen total, margen por unidad o unidades), **Chatbot** y **Previsión**. Las rondas anuladas no aparecen. Texto fijo: "Margen = precio sin IVA (10 %) menos coste de ingredientes. No incluye personal ni alquiler." Los bloques de una etapa recortada no se muestran: nada de "próximamente".

## 5. API que consume el front

Contrato completo y JSON de ejemplo: **`plan.md`, sección 7**. Resumen:

- JSON UTF-8. Dinero en **céntimos enteros** (el front formatea a euros). Fechas en ISO UTC.
- Error siempre: `{ "error": "mensaje para mostrar", "codigo": "codigo_fijo" }` → se muestra `error` tal cual.
- Rutas con clave: cabecera `X-Clave`. 401 `clave_incorrecta` → volver a pedir la clave.

| Método y ruta | Clave | Body | Respuesta |
|---|---|---|---|
| GET `/api/salud` | No | — | `{ok, ia}` |
| GET `/api/carta` | No | — | Carta: `restaurante`, `mesas`, `alergenos[{codigo,nombre}]`, `platos[]` |
| GET `/api/mesas/:n/qr` | No | — | SVG (para `<img>`) |
| POST `/api/asistente` | No | `{pregunta, plato_id?, sin_ia?}` | `{tipo, respuesta, plato_id, alergenos, modo}` |
| POST `/api/pedidos` | No | `{mesa, alergenos_marcados, sin_ia, lineas[{plato_id,cantidad,nota}]}` | 201 Pedido en `borrador` |
| PUT `/api/pedidos/:codigo/correcciones` | No | `{correcciones[{linea_id, alergeno}]}` (lista completa; `[]` deshace) | Pedido. 409 `alergeno_marcado` |
| POST `/api/pedidos/:codigo/confirmar` | No | `{acepta_avisos}` | Pedido en `recibido` |
| GET `/api/pedidos/:codigo` | No | — | Pedido (también `anulado`) |
| GET `/api/cocina/pedidos` | Sí | — | `{pedidos: [Pedido]}`, ya ordenados |
| POST `/api/cocina/pedidos/:codigo/aviso-visto` | Sí | — | Pedido |
| PATCH `/api/cocina/pedidos/:codigo` | Sí | `{estado}` (`preparando`, `listo`, `servido`, `anulado`) | Pedido. 409 `aviso_sin_ver`, `transicion_no_valida` |
| POST `/api/demo/reiniciar` | Sí | `{"confirmar": true}` | `{ok: true}` |
| GET `/api/panel?dia_semana=&orden=` *(etapa 2)* | Sí | — | `{hoy, rentabilidad}` |
| POST `/api/panel/chat` *(etapa 3)* | Sí | `{pregunta, sin_ia?}` | `{respuesta, consulta, platos, modo}` |
| GET `/api/panel/prevision?fecha=` *(etapa 4)* | Sí | — | `{fecha, dia_semana, fechas_usadas, platos}` |

**Objeto Pedido** (igual en todas las rutas): `codigo`, `numero`, `mesa`, `estado`, `creado_en`, `enviado_en`, `aviso_visto_en`, `requiere_aviso`, `modo`, `total_centimos`, `alergenos_marcados`, `alergenos_activos` y `lineas[]` con `id`, `plato_id`, `nombre`, `cantidad`, `precio_centimos`, `nota`, `modificaciones[]`, `detecciones[{alergeno, origen, texto, inicio, fin, corregida}]`, `sin_entender`, `revisar` y `avisos[{tipo, alergeno, ingredientes, mensaje}]`.

- `inicio` y `fin` marcan el trozo de la nota a resaltar (`fin` no incluido); con `origen: "ia"` van a `null`.
- Cambiar un plato, una nota o "Mis alergias" = crear otro borrador.
- Nombres de alérgenos para mostrar: los de `GET /api/carta` (gluten, crustáceos, huevos, pescado, cacahuetes, soja, leche, frutos de cáscara, apio, mostaza, sésamo, sulfitos, altramuces, moluscos).

## 6. Estructura de `frontend/`

```
frontend/
  package.json            react-router; lucide-react si lo pide docs/diseno.md
  vite.config.js          tailwindcss(), proxy /api → http://localhost:3001
  src/
    main.jsx  App.jsx  index.css
    api.js                todas las llamadas; USAR_MOCK = false al terminar
    formato.js            euros y horas
    usarConsulta.js       consulta repetida cada X segundos
    pages/  Inicio.jsx  Mesa.jsx  Cocina.jsx  Panel.jsx
    components/
      mesa/    Cabecera  HojaAlergias  ListaPlatos  HojaPlato  BarraPedido  Revision  EstadoPedido  Asistente
      cocina/  Comanda
      panel/   Hoy  Rentabilidad  Chatbot  Prevision
      PuertaClave.jsx  NotaResaltada.jsx
```

- Mientras el back no esté, `api.js` usa mocks con los JSON de `plan.md` 7.3.
- Para probar el QR en la wifi: `vite --host` y `PUBLIC_URL=http://<IP del portátil>:5173` en el back.
- En producción, el back sirve `frontend/dist` (un solo servicio).

## 7. Tests del frontend

1. La revisión pinta la modificación y el aviso.
2. Cocina: con aviso sin ver, "Empezar a preparar" desactivado y sin "Pedir otro plato"; con aviso visto, los dos funcionan; sin aviso no hay "Pedir otro plato".
3. El móvil muestra que cocina ha visto el aviso. Con `anulado`: "Cocina te pide que elijas otro plato", "Volver a la carta" abre la carta y deja de consultar esa ronda.
4. Tras "Recordar para las próximas rondas", el siguiente `POST /api/pedidos` lleva esos alérgenos en `alergenos_marcados`.

## 8. Quién y cuándo

- **Persona A · Front**: lanza `/construir`, revisa pantallas y prueba en un móvil real.
- Hitos con front: **M0** `docs/diseno.md` listo · **M2** etapa 1 construida · **M3** guion 0:00-2:00 en local, sin mock (objetivo: hoy) · **M5** panel.
- Comandos (los lanza solo A): `/construir únicamente la etapa 1 de docs/plan.md`, y después de M4, la etapa 2, etc.

## 9. Riesgos que tocan al front

| Riesgo | Qué hacemos |
|---|---|
| Front y back no encajan | Manda el contrato; mock con los JSON de 7.3. Se corrige el lado que se desvía |
| El cliente no mira el móvil | La tarjeta cambia sola en unos segundos |
| Cocina pulsa "Pedir otro plato" por error | Solo sale en rojas y con el aviso visto |
| Quedan alergias de un ensayo en el móvil | "Reiniciar demo" no limpia el móvil: desmarcarlas en "Mis alergias" |
| Otro comensal no ve el estado | A propósito (privacidad): solo lo ve el móvil que pidió |
