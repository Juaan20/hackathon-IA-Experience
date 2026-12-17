# Backend de La Comanda — documentación técnica

> Esto documenta **solo el backend**. El front y el proyecto completo tienen su propio README.

Todo lo que se afirma aquí sale del código de `backend/src`, `backend/tests` y `backend/package.json`. Lo que no se ha podido comprobar está en [Pendiente de documentar](#pendiente-de-documentar).

## Índice

1. [Stack y requisitos](#1-stack-y-requisitos)
2. [Cómo arrancar en local](#2-cómo-arrancar-en-local)
3. [Arquitectura](#3-arquitectura)
4. [Modelo de datos](#4-modelo-de-datos)
5. [Contrato de la API](#5-contrato-de-la-api)
6. [Tests](#6-tests)
7. [Decisiones de seguridad](#7-decisiones-de-seguridad)
8. [Pendiente de documentar](#pendiente-de-documentar)

## 1. Stack y requisitos

| Qué | Detalle |
|---|---|
| Node | `>=24.0.0 <25.0.0` (campo `engines`) |
| Módulos | ESM (`"type": "module"`) |
| Servidor | Express `^5.3.0` |
| Base de datos | `node:sqlite` (`DatabaseSync`, incluido en Node: sin dependencias nativas) |
| QR | `qrcode` `^1.5.4` (SVG) |
| Tests | Vitest `^5.1.2` + `supertest` `^7.3.2` (solo `devDependencies`) |
| IA (opcional) | Groq vía `fetch` nativo; no hay SDK |

Criptografía, cookies y límites de peticiones están hechos con `node:crypto` y código propio: no hay `cookie-parser`, `helmet` ni `express-rate-limit`.

## 2. Cómo arrancar en local

Terminal: cualquiera. Carpeta: `backend/`.

```bash
npm install
npm run dev     # arranca con --watch y lee .env si existe
```

| Comando | Qué hace (de `package.json`) |
|---|---|
| `npm run dev` | `node --env-file-if-exists=.env --watch src/index.js` |
| `npm start` | `node --env-file-if-exists=.env src/index.js` |
| `npm run seed` | `node src/seed.js`: borra y recrea los datos del restaurante de prueba (`lacomanda`) con el seed pequeño de los tests |
| `npm run demo` | `node --env-file-if-exists=.env src/demo.js`: recarga la demo «El Somarda» |
| `npm test` | `vitest run` |

Si no existe `.env`, arranca igual con los valores por defecto. En la raíz del repo, `npm start` delega en este `npm start`.

Al arrancar (`src/index.js`): si el restaurante de prueba no tiene carta, carga la demo de El Somarda (~7 meses de actividad inventada); después `sembrarSiVacio()` completa lo que falte del restaurante de prueba. Escucha en `PORT` (3001 por defecto). Si existe `frontend/dist`, también sirve la web compilada.

### Variables de entorno

Todas son opcionales. Esta lista sale de buscar `process.env` en el código (ver nota abajo). Solo nombres y para qué sirven; no se incluye ningún valor real.

| Variable | Para qué sirve |
|---|---|
| `PORT` | Puerto del servidor (por defecto 3001). |
| `DB_FILE` | Ruta del archivo SQLite. Por defecto `backend/data.db`. `:memory:` = en memoria (lo usan los tests). |
| `NODE_ENV` | Con `production`: cookie `Secure`, cabecera HSTS, y contraseñas de prueba aleatorias si no se dan las `*_DEMO`. |
| `PUBLIC_URL` | URL pública de la web. Se usa para los QR (por defecto `http://localhost:5173`) y como origen permitido extra en la comprobación anti-CSRF. |
| `IA_API_KEY` | Clave de Groq. Sin ella, la IA queda desactivada y todo funciona con diccionario y plantillas. |
| `IA_MODELO` | Modelo de texto de Groq. |
| `IA_MODELO_VISION` | Modelo para analizar fotos de platos. |
| `IA_TIMEOUT_MS` | Tiempo máximo de espera a la IA (3500 ms por defecto; con foto, al menos 15 s). |
| `CLAVE_COCINA_DEMO` | Código de cocina del restaurante de prueba; en producción también hace fijos los de sus TPV. |
| `CONTRASENA_DEMO` | Contraseña del dueño de la cuenta de prueba. |
| `PERMITIR_REINICIO_DEMO` | En producción, `1` habilita `POST /api/demo/reiniciar`; sin ella, esa ruta da 404. |
| `LIMITE_IA_POR_MINUTO` | Peticiones a la IA por IP y minuto. |
| `LIMITE_PEDIDOS_POR_MINUTO` | Pedidos por IP y minuto. |
| `LIMITE_LLAMADAS_POR_MINUTO` | Llamadas al camarero por IP y minuto. |
| `LIMITE_FALLOS_CLAVE_POR_MINUTO` | Fallos de código de puesto por IP y minuto antes de bloquear. |
| `LIMITE_LOGIN_EMAIL_POR_MINUTO` | Intentos de login por email y minuto. |
| `CORREO_PROVEEDOR` | `brevo` o `resend` para enviar correos del dueño. Si falta, se deduce de la clave (`re_…` → Resend). |
| `CORREO_API_KEY` | Clave del proveedor de correo. Sin ella (o sin `CORREO_REMITENTE`), el envío real no existe. |
| `CORREO_REMITENTE` | Remitente verificado: `El Somarda <hola@dominio>` o `hola@dominio`. |
| `CORREO_DESTINATARIOS_PERMITIDOS` | Opcional: emails separados por comas a los que se puede enviar; si está vacío, cualquiera con email válido. |
| `LIMITE_CORREOS_POR_MINUTO` | Envíos de correo por IP y minuto (por defecto 5). |
| `LIMITE_CORREOS_POR_DIA` | Envíos de correo por restaurante y día (por defecto 20). |

> **Nota:** no he leído `backend/.env.example` porque en esta sesión estaba bloqueado por una regla de permisos. Las variables de arriba son las que usa el código; hay que cotejarlas a mano con ese archivo (ver [Pendiente](#pendiente-de-documentar)).

## 3. Arquitectura

Flujo general: **ruta (`routes/`) → lógica (`src/*.js`) → base de datos (`db.js`)**. Las rutas validan lo mínimo y delegan; la lógica de negocio y el SQL viven en los módulos de `src/`.

### Núcleo

| Archivo | Qué hace |
|---|---|
| `index.js` | Punto de entrada: carga la demo o el seed si hace falta y levanta el servidor. |
| `app.js` | `crearApp()`: monta Express, cabeceras de seguridad (CSP, HSTS…), anti-CSRF por `Origin`, límites de cuerpo, rutas y manejador de errores. Define `ErrorApi`. |
| `db.js` | Abre SQLite, crea las tablas, aplica las migraciones y exporta `db`, `enTransaccion`, `leerPlatos`, `DEMO` y `MESAS`. |
| `limite.js` | Límites de peticiones por IP en ventana fija de 60 s. |
| `clave.js` | Middlewares que exigen el código de un puesto (`X-Clave`). |
| `cuenta.js` | Hash de contraseñas (scrypt), sesiones del dueño por cookie, registro y login. |
| `mesaSegura.js` | Token firmado (HMAC) de cada mesa para el QR; regenerar QR. |
| `sesionesMesa.js` | Sesiones de mesa: abrir/cerrar, unirse desde el móvil, token `X-Sesion`. |
| `puestos.js` | Puestos de trabajo (TPV, cocina), sus códigos y su identificación. |

### Dominio

| Archivo | Qué hace |
|---|---|
| `restaurantes.js` | Restaurante de la ruta, carta pública y editor de carta del dueño. |
| `pedidos.js` | Crear, corregir, confirmar y cambiar de estado los pedidos. |
| `cobros.js` | Cuenta de la mesa y cobro. |
| `sala.js` | Plano de sala, llamadas al camarero y pedido de la mesa. |
| `menuDia.js` | Menú del día. |
| `fotos.js` | Foto de cada plato y logo del restaurante. |
| `panel.js` | Rentabilidad, panel y previsión del dueño. |
| `alergenos.js` | Los 14 alérgenos y su diccionario. |
| `notas.js` | Lee la nota de un plato (alergias, modificaciones) sin IA. |
| `decidir.js` | Decide los avisos de alérgenos: solo el código decide, no la IA. |

### IA (opcional) y textos

| Archivo | Qué hace |
|---|---|
| `ia.js` | Único módulo que llama a Groq. Nunca lanza: ante cualquier fallo devuelve `null`. |
| `notasIA.js` | La IA solo puede *añadir* a lo que ya detecta el diccionario. |
| `asistente.js` / `asistenteIA.js` | Asistente de alérgenos: la IA extrae plato y alérgenos; la respuesta es una plantilla del código. |
| `chat.js` | Chatbot del dueño (diccionario, plantillas y validador de la redacción de la IA). |
| `correos.js` | Borrador de correo y envío real confirmado por Brevo o Resend (si hay proveedor configurado). |
| `correoConfig.js` | Lee `CORREO_PROVEEDOR`, `CORREO_API_KEY` y `CORREO_REMITENTE`; dice si el envío está disponible. |
| `sugerir.js` / `recetario.js` | Propuesta de ingredientes para un plato nuevo (IA → recetario → nada). |

### Datos de ejemplo

| Archivo | Qué hace |
|---|---|
| `seed.js` | `sembrar()` borra y recrea los datos del restaurante de prueba; es el que usan los tests. |
| `demo.js` | Demo «El Somarda»: carta con fotos (`backend/demo/`) y ~7 meses de actividad con semilla fija. |

### `routes/`

Cada archivo es un `Router` de Express. `app.js` monta las de restaurante (`carta`, `asistente`, `pedidos`, `cocina`, `tpv`, `mesa`) **dos veces**: bajo `/api/r/:rid/...` (restaurante indicado) y bajo `/api/...` (restaurante de prueba `lacomanda`). `cuenta`, `dueno` y `panel` solo cuelgan de `/api`; `demo` solo de `/api` sin `:rid`.

| Archivo | Contenido |
|---|---|
| `carta.js` | Salud, carta, foto, logo y QR de cocina. |
| `asistente.js` | Pregunta de alérgenos. |
| `pedidos.js` | Ciclo del pedido desde el móvil. |
| `mesa.js` | Unirse a la mesa, ver «La mesa», llamar al camarero. |
| `cocina.js` | Pedidos de cocina y de barra. |
| `tpv.js` | Plano de sala, cuenta, cobro, abrir/cerrar mesa. |
| `cuenta.js` | Registro, login, logout y cuenta. |
| `dueno.js` | Ajustes, carta, puestos, sala, QR y cobros del dueño. |
| `panel.js` | Panel, chatbot y previsión. |
| `demo.js` | Reiniciar la demo. |

Fuera de `src/`: `scripts/probar-ia.js` (prueba manual contra Groq, **no** forma parte de los tests y gasta cupo) y `demo/` (fotos de la demo y sus licencias, `FOTOS.md`).

## 4. Modelo de datos

SQLite; `PRAGMA foreign_keys = ON`. Las tablas se crean con `CREATE TABLE IF NOT EXISTS` en `db.js`, y las columnas añadidas después con `ALTER TABLE ... ADD COLUMN` si faltan (migraciones idempotentes en el mismo archivo; no hay carpeta de migraciones).

```
restaurantes ─┬─ duenos ── sesiones               (cuenta y cookie del dueño)
              ├─ categorias ── platos ─┬─ ingredientes
              │                        └─ fotos_platos
              ├─ pedidos ── lineas ──► platos
              │      └──► cobros                  (pedidos.cobro_id)
              ├─ cobros ──► puestos               (cobros.puesto_id)
              ├─ llamadas
              ├─ puestos                          (tpv | cocina)
              ├─ sesiones_mesa ── tokens_sesion   (móviles unidos a una mesa)
              └─ logos_restaurantes
```

| Tabla | Para qué | Relaciones clave |
|---|---|---|
| `restaurantes` | Un local: nombre, nº de mesas, marca (color, lema, logo), zonas, menú del día, secreto de los QR, `auto_abrir`. | `id` es texto; el de prueba es `lacomanda`. |
| `duenos` | Cuenta del dueño (email único, hash de contraseña). | 1 dueño ↔ 1 restaurante (`restaurante_id` único). |
| `sesiones` | Sesión del dueño (hash del token y caducidad). | `dueno_id`, se borra en cascada. |
| `categorias` | Categorías de la carta (`destino` cocina/barra). | `restaurante_id`; nombre único por restaurante. |
| `platos` | Platos con precio, coste, alias, trazas, agotado, oculto, vegano/vegetariano, versión de foto. | `restaurante_id`, `categoria_id`. |
| `ingredientes` | Ingredientes de cada plato y sus alérgenos. | `plato_id`. |
| `pedidos` | Pedido de una mesa: código UUID, estado, avisos de alérgenos, fecha. | `restaurante_id`, `cobro_id` opcional. |
| `lineas` | Líneas del pedido con precio y análisis de la nota. | `pedido_numero` (cascada), `plato_id`. |
| `cobros` | Cobro de una mesa (método, total, fecha). | `restaurante_id`, `puesto_id` opcional. |
| `llamadas` | Avisos de la mesa al camarero. | `restaurante_id`. |
| `puestos` | TPV y cocina con su código (solo hash). | `restaurante_id`. |
| `sesiones_mesa` | Mesa abierta: quién la abrió, última actividad, cierre. | `restaurante_id`, `puesto_id` opcional. |
| `tokens_sesion` | Tokens (hash) de los móviles unidos a una mesa abierta. | `sesion_id` (cascada). |
| `fotos_platos`, `logos_restaurantes` | Bytes de las imágenes. | `plato_id` / `restaurante_id` (cascada). |

El detalle de campos y tipos está en `db.js`. El modelo explicado por etapas está en [`docs/plan.md`](../docs/plan.md), secciones 5, 13.2, 14, 15, 17.2 y 18.1.

## 5. Contrato de la API

Los ejemplos JSON completos de cada objeto (Carta, Pedido, Cuenta…) **no se repiten aquí**: están en [`docs/plan.md`](../docs/plan.md), sección 7.3 (más 13.3, 17.3 y 18.2 para las etapas 6, 9 y 10).

Normas comunes (comprobadas en `app.js`):

- Error: `{ "error": "mensaje", "codigo": "codigo_fijo" }`. `400 datos_no_validos`, `404 ruta_no_encontrada`, `500 error_interno`.
- Cuerpo JSON máximo 20 kB; 1,5 MB en `/api/dueno/platos` y `/api/dueno/restaurante/logo` (solo si hay sesión).
- Peticiones que cambian datos con cabecera `Origin` de otra web: `403 origen_no_permitido`.

**Tipos de acceso:**

| Acceso | Cómo se envía | Error si falla |
|---|---|---|
| Público | — | — |
| Sesión del dueño | cookie `sesion` | `401 sesion_no_valida` |
| Puesto | cabecera `X-Clave` con el código del puesto | `401 clave_incorrecta` · `429 demasiados_intentos` |
| QR de mesa | cabecera `X-Mesa` (token del QR) | `403 mesa_sin_permiso` |
| Sesión de mesa | cabecera `X-Sesion` (token que devuelve *unirse*) | `403 sesion_no_valida` |

Prefijo: `/api` (restaurante de prueba) o `/api/r/:rid` (restaurante `:rid`; si no existe, `404 restaurante_no_existe`). Las rutas de la tabla de abajo existen con ambos prefijos, salvo las marcadas «solo `/api`».

### Públicas y de la mesa

| Método y ruta | Para qué | Necesita | Error relevante |
|---|---|---|---|
| GET `/salud` | Estado y si la IA está configurada | Público | — |
| GET `/carta` | Carta pública | Público | `restaurante_no_existe` |
| GET `/platos/:id/foto` | Foto del plato | Público | — |
| GET `/logo` | Logo del restaurante | Público | — |
| GET `/cocina/qr` | QR del enlace de cocina | Público | — |
| POST `/asistente` | Pregunta de alérgenos | Público (IA con límite) | `404 plato_no_existe` |
| POST `/mesas/:n/unirse` | El móvil se une a la mesa | `X-Mesa` | `403 mesa_sin_permiso`; `409 mesa_cerrada` |
| GET `/mesas/:n/pedido` | «La mesa»: lo pedido desde que se abrió la sesión de la mesa (no lo que dejó sin cobrar un grupo anterior) | `X-Sesion` | `403 sesion_no_valida` |
| POST `/mesas/:n/llamadas` | Llamar al camarero | `X-Sesion` | `429 demasiados_intentos` |
| POST `/pedidos` | Crear pedido (borrador) | `X-Sesion` | `429 demasiados_intentos`; `403 sesion_no_valida` |
| PUT `/pedidos/:codigo/correcciones` | Corregir el borrador | Código UUID del pedido | `404 pedido_no_existe` |
| POST `/pedidos/:codigo/confirmar` | Confirmar y enviar | Código UUID del pedido | `409 aviso_sin_aceptar` |
| GET `/pedidos/:codigo` | Leer un pedido | Código UUID del pedido | `404 pedido_no_existe` |

### Cocina, barra y TPV (puestos)

| Método y ruta | Para qué | Necesita | Error relevante |
|---|---|---|---|
| GET `/puesto` | Comprobar un código y saber qué puesto es | `X-Clave` + `X-Puesto-Tipo` (`tpv` o `cocina`) | `401 clave_incorrecta` |
| GET `/cocina/pedidos` | Pedidos de cocina | Puesto **cocina** | `401 clave_incorrecta` |
| POST `/cocina/pedidos/:codigo/aviso-visto` | Marcar el aviso de alérgenos como visto | Puesto cocina | `409 sin_aviso` |
| PATCH `/cocina/pedidos/:codigo` | Cambiar de estado | Puesto cocina | `409 transicion_no_valida` |
| GET `/barra/pedidos` | Pedidos de barra | Puesto **TPV** | `401 clave_incorrecta` |
| POST `/barra/pedidos/:codigo/aviso-visto` | Aviso visto en barra | Puesto TPV | — |
| PATCH `/barra/pedidos/:codigo` | Estado en barra | Puesto TPV | — |
| GET `/tpv/sala` | Plano de sala | Puesto TPV | `401 clave_incorrecta` |
| GET `/tpv/mesas/:n/cuenta` | Cuenta de la mesa | Puesto TPV | `404 mesa_no_existe` |
| POST `/tpv/mesas/:n/cobrar` | Cobrar | Puesto TPV | `409 cuenta_vacia` |
| POST `/tpv/mesas/:n/abrir` | Abrir mesa (201 nueva, 200 si ya estaba) | Puesto TPV | `404 mesa_no_existe` |
| POST `/tpv/mesas/:n/cerrar` | Cerrar mesa | Puesto TPV | `409 cuenta_pendiente` |
| PATCH `/tpv/llamadas/:id/atender` | Atender una llamada | Puesto TPV | — |
| POST `/demo/reiniciar` | Recrear los datos de prueba (**solo `/api`**) | Puesto cocina + `{"confirmar": true}` | `404 ruta_no_encontrada` en producción sin `PERMITIR_REINICIO_DEMO=1` |
| POST `/dueno/demo/reiniciar` | Recargar El Somarda desde Ajustes (**solo `/api`**) | Sesión de dueño del restaurante de prueba + `{"confirmar": true}` | `404 ruta_no_encontrada` en producción sin `PERMITIR_REINICIO_DEMO=1` o si el dueño no es el de la demo |

### Cuenta del dueño (solo `/api`)

| Método y ruta | Para qué | Necesita | Error relevante |
|---|---|---|---|
| POST `/cuenta/registro` | Crear cuenta y restaurante | Público | `409 email_ya_registrado`; `429` |
| POST `/cuenta/entrar` | Login | Público | `401 credenciales_incorrectas`; `429` |
| POST `/cuenta/salir` | Cerrar sesión | Sesión | `401 sesion_no_valida` |
| GET `/cuenta` | Cuenta y restaurante | Sesión | `401 sesion_no_valida` |

### Dueño (solo `/api`, todas con sesión → `401 sesion_no_valida`)

| Método y ruta | Para qué |
|---|---|
| PUT `/dueno/restaurante` | Nombre, mesas, color, lema, `auto_abrir` |
| PUT · DELETE `/dueno/restaurante/logo` | Subir o quitar el logo |
| PUT `/dueno/zonas` | Zonas del plano de sala |
| PUT `/dueno/clave-cocina` | Código de todos los puestos de cocina (compatibilidad) |
| GET · POST `/dueno/puestos` | Listar o crear puestos (`409 clave_repetida`) |
| PUT · DELETE `/dueno/puestos/:id` | Editar o borrar (`404 puesto_no_existe`; `409 ultimo_puesto`) |
| GET `/dueno/carta` | Carta con costes |
| POST `/dueno/categorias` · PUT `/dueno/categorias/:id` | Crear o renombrar categoría |
| POST `/dueno/platos` · PUT `/dueno/platos/:id` | Crear o editar plato |
| PUT `/dueno/platos/:id/agotado` | Marcar agotado |
| PUT · DELETE `/dueno/platos/:id/foto` | Foto del plato |
| POST `/dueno/platos/sugerir` | Ingredientes sugeridos (IA o recetario) |
| GET · PUT `/dueno/menu-dia` | Menú del día |
| GET `/dueno/sala` · PATCH `/dueno/llamadas/:id/atender` | Plano de sala y llamadas |
| GET `/dueno/mesas/enlaces` | Enlaces con token de cada mesa |
| GET `/dueno/mesas/:n/qr` | QR de la mesa (`404 mesa_no_existe`) |
| POST `/dueno/mesas/regenerar-qr` | Invalida todos los QR anteriores |
| GET `/dueno/cuentas` · GET `/dueno/mesas/:n/cuenta` | Cuentas abiertas |
| POST `/dueno/mesas/:n/cobrar` | Cobrar desde el dueño |
| POST `/dueno/correos/borrador` | Borrador de correo (no se envía) |
| POST `/dueno/correos/enviar` | Envío real confirmado (`confirmar: true`); 404 sin proveedor configurado |

### Panel (solo `/api`, con sesión)

| Método y ruta | Para qué |
|---|---|
| GET `/panel` | Rentabilidad (query `dia_semana` 0–6 y `orden`) |
| POST `/panel/chat` | Chatbot (`pregunta` de 1 a 300 caracteres, `sin_ia` opcional) |
| GET `/panel/prevision` | Previsión (query `fecha` opcional) |

## 6. Tests

Terminal: cualquiera. Carpeta: `backend/`.

```bash
npm test                              # todo (vitest run)
npx vitest run tests/limite.test.js   # un archivo
```

`vitest.config.js` pone `DB_FILE=:memory:` (cada archivo de test usa su propia base en memoria), vacía `IA_API_KEY` (los tests **nunca** llaman a Groq; `groq.test.js` simula `fetch`) y sube los límites de peticiones; los tests de límites los bajan ellos mismos.

Estado al escribir esto: **29 archivos, 356 tests, todos en verde** (`npm test`, ~40 s).

| Tipo | Archivos | Qué cubre |
|---|---|---|
| Unitarios (sin `supertest`) | `notas`, `diccionario`, `chat`, `chat-ia`, `chat-responder`, `asistente-ia`, `notas-ia`, `ia`, `groq`, `limite`, `panel`, `seed`, `demo` | Lectura de notas y alérgenos, diccionario, chatbot, IA simulada y sus fallos, límites de peticiones, cálculo del panel, seed y demo. |
| Integración (`supertest` sobre `crearApp()`) | `pedidos`, `pedidosIA`, `asistente`, `asistente-integracion`, `cobros`, `correos`, `dieta`, `logo`, `routes-panel`, `etapa5-datos`, `etapa5-rutas`, `etapa6`–`etapa10` | Rutas completas con base en memoria: pedidos, cobros, cuenta y sesión, carta, puestos, tokens de mesa, sesiones de mesa, cabeceras y límites. |

`tests/ayuda.js` es el apoyo común (claves de prueba, `crearApp()`, tokens de mesa y de sesión).

La clasificación de la tabla es por si el archivo usa `supertest`/`ayuda.js`; algunos «unitarios» tocan la base en memoria.

**E2E con Playwright:** en `origin/main` **no existen** (no hay carpeta `e2e/` versionada ni dependencia de Playwright en `package.json`). Ver [Pendiente](#pendiente-de-documentar).

## 7. Decisiones de seguridad

- **Contraseñas y códigos con hash.** Contraseñas de dueños y códigos de puestos se guardan con scrypt + sal aleatoria (`sal:hash`). Se comparan en tiempo constante (`timingSafeEqual`) y con la versión asíncrona en las rutas, para no bloquear el servidor. Los puestos nunca devuelven su hash a la API.
- **Login sin pistas.** Si el email no existe se calcula igualmente un hash de relleno: la respuesta tarda lo mismo y el error no revela si falló el email o la contraseña.
- **Sesiones.** Token aleatorio; en la base solo se guarda su SHA-256. Cookie `HttpOnly`, `SameSite=Lax`, `Secure` en producción o si la petición llega por HTTPS; dura 7 días.
- **Mesas.** El QR lleva un token HMAC-SHA256 por mesa (22 caracteres) que solo sirve para *unirse*. Pedir, ver «La mesa» y llamar exigen el token de sesión (`X-Sesion`), de la que en base solo se guarda el hash. Cierra al cobrar, al «Cerrar mesa» o tras 4 h sin actividad. «Regenerar QR» invalida todos los impresos.
- **Límites de peticiones por IP** (ventana de 60 s, en memoria, con tope de 50.000 claves): IA (8/min por defecto), pedidos (30), llamadas (10), fallos de código de puesto (10), registro y login (5 por IP) y login por email (5). Configurables con las variables `LIMITE_*`; `0` o menos lo desactiva. Detrás de proxy usa `trust proxy = 1`. Al ser en memoria, se reinician con el servidor.
- **Cabeceras.** `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, COOP y CORP; CSP en lo que no es `/api`; HSTS en producción.
- **Anti-CSRF.** Además de `SameSite=Lax`, las peticiones que cambian datos y traen `Origin` solo se aceptan si coincide con el `Host` o con `PUBLIC_URL`.
- **Cuenta de prueba.** En producción, sin `CLAVE_COCINA_DEMO` ni `CONTRASENA_DEMO`, las contraseñas de prueba son aleatorias y nadie las conoce (no se puede entrar). Fuera de producción tienen valores fijos de desarrollo (definidos en `cuenta.js`). `POST /api/demo/reiniciar` no existe en producción salvo `PERMITIR_REINICIO_DEMO=1`.
- **IA acotada.** Solo `ia.js` habla con Groq y nunca lanza; la IA no decide avisos de alérgenos (los decide `decidir.js`) y el servidor nunca envía correos.
- **Base de datos antigua.**
  - Si `platos` no tiene la columna `restaurante_id` (base de antes de la etapa 5), **no se convierte**: se renombra a `<archivo>.antes-etapa5-<timestamp>.db` y se crea una nueva (con aviso por consola). No se hace con `:memory:`.
  - Si es más reciente pero le faltan columnas o tablas, se **migra en el arranque** sin perder datos (`ADD COLUMN`, puestos por defecto, renombrado del restaurante `demo` a `lacomanda`, etc.).

## Pendiente de documentar

- **`backend/.env.example` no se ha leído** (bloqueado por una regla de permisos de la sesión). La tabla de variables sale del código; hay que comprobar que `.env.example` las lista todas con las mismas descripciones.
- **E2E de Playwright:** no están en `origin/main`. En el árbol local hay carpetas `e2e/` y `test-results/` sin versionar (la carpeta `e2e/` está vacía). Cuando se fusionen, falta documentar cómo lanzarlos y qué cubren.
- **`docs/plan.md` está desfasado en algunas rutas.** Por ejemplo, la sección 7.1 lista `GET /api/mesas/:n/qr` como pública, pero en el código ya no existe: el QR de mesa se sirve en `GET /api/dueno/mesas/:n/qr` con sesión. Esta tabla sigue el código; conviene actualizar el plan.
- **Códigos de error por ruta incompletos.** Aquí solo va el más relevante. Los códigos propios de `pedidos`, `cobros`, `menuDia`, `fotos` y `restaurantes` no se han listado uno a uno (ver `docs/plan.md` 7.1–7.3).
- **Cuerpos de petición y respuesta** de las rutas de la etapa 6 en adelante: solo se enlaza al plan; no se ha contrastado campo a campo con el código.
- **Despliegue:** no hay documentación de despliegue en `backend/`. Solo consta que el `package.json` raíz tiene `build` y `start`, y que el código contempla `NODE_ENV=production`, `PUBLIC_URL` y proxy.
- **Tabla de tipos de test:** la separación unitario/integración es por uso de `supertest`, no una convención del proyecto.
