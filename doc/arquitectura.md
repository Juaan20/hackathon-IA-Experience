# Arquitectura

## Visión general

Un frontend en React y un backend en Express que guarda todo en SQLite. El frontend llama al backend por `/api/...` (en desarrollo, a través del proxy de Vite).

```
Móvil del cliente ──┐
Pantalla de cocina ─┼──►  Frontend (React + Vite + Tailwind)  ──/api──►  Backend (Express)  ──►  SQLite
TPV / barra ────────┤                                                        │
Panel del dueño ────┘                                                        └──► Groq (IA, opcional)
```

| Pieza | Tecnología |
|---|---|
| Frontend (`frontend/`) | React 19, Vite 8, Tailwind CSS 4, React Router |
| Backend (`backend/`) | Node 24, Express 5, `node:sqlite` (incluido en Node) |
| IA (opcional) | Groq, por `fetch` |
| Tests | Vitest en ambos lados; `supertest` en el backend; Playwright para el recorrido completo (`e2e/`) |

## Quién usa qué

| Quién | Pantalla | Ruta | Cómo entra |
|---|---|---|---|
| Cliente | Carta, pedido y seguimiento | `/r/<restaurante>/mesa/<n>` | Escanea el QR de su mesa |
| Cocina | Comandas por estado | `/r/<restaurante>/cocina` | Código del puesto |
| Sala y barra | TPV: plano de mesas, cuenta y cobro | `/r/<restaurante>/tpv` | Código del puesto |
| Dueño | Panel, editor de carta y ajustes | `/panel`, `/dueno/carta`, `/dueno/ajustes` | Email y contraseña |

Cada dueño tiene su restaurante, con su carta, sus mesas y sus puestos. Un restaurante se identifica por un id estable que forma parte de la URL del QR.

## El recorrido de un pedido

1. El cliente escanea el QR. El servidor comprueba un token firmado y abre una sesión de la mesa que solo vale mientras la mesa esté abierta.
2. El cliente añade platos y notas. Al pulsar «Revisar pedido», el servidor lee cada nota, cruza las alergias con la ficha del plato y devuelve los avisos antes de enviar nada.
3. Si hay un aviso, el cliente tiene que aceptarlo. El pedido llega a cocina con el aviso en rojo y en primera posición.
4. Cocina debe pulsar «Aviso visto» antes de preparar. Si no puede servir ese plato, pulsa «Pedir otro plato» y la ronda se anula; el móvil del cliente lo muestra solo.
5. El estado (recibido, preparando, listo, servido) se actualiza en el móvil que hizo el pedido.
6. El TPV cobra la mesa (efectivo o tarjeta, con IVA desglosado) y cierra la sesión: el QR deja de servir para pedir.
7. Los pedidos servidos alimentan el panel. Los anulados no suman.

## Qué decide la IA y qué decide el código

| La IA puede | El código decide siempre |
|---|---|
| Entender una nota escrita con palabras raras («los bichos con pinzas» → crustáceos) | Qué alérgenos avisan y con qué texto |
| Extraer de qué plato y de qué alérgeno pregunta el cliente | La respuesta del asistente: sale de una plantilla con la ficha, y nunca dice «seguro» ni «apto» |
| Entender una pregunta del dueño y redactar la respuesta | Las cifras: salen de las mismas consultas del panel; si la IA redacta algo que no cuadra, se descarta |
| Redactar el borrador de un correo | El envío: exige un clic y una confirmación del dueño |

Reglas de seguridad de este reparto:

- La IA **solo puede añadir** alérgenos a lo que ya detecta el diccionario, nunca quitarlos.
- La IA tiene un tiempo máximo de 3,5 s. Si falla, tarda o se acaba el cupo, la app sigue con el diccionario y las plantillas, sin mostrar errores.
- Sin clave de IA, toda la aplicación funciona.
- La nota literal del cliente llega siempre a cocina; lo que no se entiende va marcado en ámbar para que cocina lo revise.

## Backend

El flujo es **ruta → lógica → base de datos**. Las rutas (`backend/src/routes/`) validan lo mínimo y delegan en módulos de `backend/src/`. Los módulos con más peso:

| Módulo | Qué hace |
|---|---|
| `notas.js`, `alergenos.js` | Lee la nota de un plato y la compara con los 14 alérgenos del Reglamento (UE) 1169/2011 |
| `decidir.js` | Decide los avisos de alérgenos |
| `pedidos.js` | Ciclo de vida del pedido y sus estados |
| `sesionesMesa.js`, `mesaSegura.js` | QR firmado y sesiones de mesa |
| `cobros.js`, `sala.js` | Cuenta, cobro y plano de sala |
| `panel.js` | Margen por plato, ventas de hoy y previsión |
| `chat.js`, `ia.js`, `asistenteIA.js`, `notasIA.js` | Chatbot del dueño y todo lo que habla con la IA |
| `demo.js`, `seed.js` | Datos de ejemplo |

El detalle (todas las rutas, las tablas, las variables de entorno y las decisiones de seguridad) está en [backend/README.md](../backend/README.md).

## Frontend

| Carpeta | Contenido |
|---|---|
| `frontend/src/pages/` | Una página por pantalla: Mesa, Cocina, Tpv, Panel, Entrar, EditorCarta, Ajustes, Portada |
| `frontend/src/components/mesa/` | Carta, ficha del plato, revisión del pedido, asistente de alérgenos, estado del pedido |
| `frontend/src/components/cocina/` | Tablero de comandas, cronómetro y sonido |
| `frontend/src/components/panel/` | Cifras, gráficos, rentabilidad, previsión, chatbot y correos |
| `frontend/src/components/dueno/` | Formulario de plato, sala, puestos y cuentas |
| `frontend/src/api.js` | Todas las llamadas al backend en un único archivo |

## Previsión y panel

El panel calcula el margen de cada plato como `precio sin IVA − coste`. La previsión de cuánto preparar para un día usa las **4 últimas fechas del mismo día de la semana** e indica la media, el mínimo y el máximo. Con el día en curso compara lo vendido con lo previsto y avisa con «Queda poco» a partir del 80 %.

## Límites conocidos

- El restaurante rellena las fichas de alérgenos: si una ficha está incompleta, la app dice «No consta, pregunta en cocina». No sustituye al personal.
- Con IA activa, la nota sale a un proveedor externo (Groq). Por eso la demo usa datos inventados y existe el modo sin IA.
- No es un TPV completo: no hay facturas, cierres de caja ni datáfono.
- Los límites de peticiones se guardan en memoria y se reinician con el servidor.
