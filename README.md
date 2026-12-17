# La Comanda

Aplicación web para restaurantes: el cliente pide desde el QR de su mesa, las alergias y notas llegan marcadas a cocina, y el dueño gestiona carta, sala, cobros y rentabilidad desde el panel. Multirestaurante: cada dueño tiene su cuenta, su carta, sus mesas y sus puestos (cocina, TPV).

## Qué hace

**Para el cliente (móvil, `/r/<restaurante>/mesa/<n>`)**
- Carta por categorías con alérgenos, trazas, vegano/vegetariano, agotados, menú del día y versión en inglés.
- Notas por plato: la app separa modificaciones ("sin cebolla") de alergias ("alérgica al marisco") y las cruza con la ficha del plato. La IA solo puede añadir alergias; el diccionario y el aviso final los decide siempre el código.
- Aviso antes de enviar, confirmación con aviso en rojo, "recordar para las próximas rondas" y "pedir otro plato"/anulación de ronda.
- Asistente de alérgenos que responde con la ficha (y dice "no consta, pregunta en cocina" si el dato no está).
- Seguimiento del pedido en tiempo real, cuenta de la mesa, llamada al camarero y pedido compartido de la mesa.

**Para cocina y sala**
- Cocina con columnas por estado, comandas con aviso de alérgenos en rojo, "aviso visto" obligatorio, cronómetro y sonido.
- TPV/barra: plano de sala, abrir/cerrar mesa, cuenta desglosada (base + IVA 10 %), cobro en efectivo o tarjeta y ticket resumen.

**Para el dueño (`/` → login → panel)**
- Registro y login con email y contraseña; una cuenta por restaurante, con id estable y QR por mesa.
- Editor de carta (categorías, platos, ingredientes con alérgenos, trazas, coste, foto, logo), ajustes de cocina/TPV, número de mesas y QR imprimibles.
- Panel con rentabilidad por plato y margen, ventas de hoy, gráficos, previsión de preparación y chatbot de preguntas libres (con caché de 60 s).
- Agente de correos: la IA redacta asunto y cuerpo, el dueño los edita y elige abrirlo en su correo (Gmail/`mailto:`) o enviarlo desde el servidor (confirmación explícita, límites y proveedor configurado).

## Stack

- **Frontend** (`frontend/`): React 19 + Vite 8 + Tailwind CSS 4, React Router, lucide-react, Vitest + Testing Library, oxlint.
- **Backend** (`backend/`): Node 24 + Express 5, ESM, SQLite mediante `node:sqlite` (incluido en Node), `qrcode`, Vitest + supertest.
- **IA opcional**: Groq vía `fetch` (texto y visión). Sin clave, todo funciona con diccionario y plantillas.

## Estructura

```
backend/
  src/            lógica de dominio (pedidos, alergias, panel, correos…)
  src/routes/     routers de Express (carta, mesa, cocina, tpv, dueno, panel…)
  tests/          tests de unidad e integración con Vitest + supertest
  demo/           fotos de la demo
  scripts/        probar-ia.js (prueba manual contra Groq)
frontend/
  src/pages/      Portada, Mesa, Cocina, Tpv, Panel, Entrar, EditorCarta, Ajustes
  src/components/ componentes de mesa, cocina, panel y dueño
doc/              índice, arquitectura, diseño, demo, pitch y plan detallado
```

## Requisitos

- Node `>=24 <25` y npm.

## Arranque en desarrollo

```bash
# Terminal 1 — backend (http://localhost:3001)
cd backend
npm install
npm run dev

# Terminal 2 — frontend (http://localhost:5173, proxy /api → 3001)
cd frontend
npm install
npm run dev
```

Sin `backend/.env`, arranca con valores por defecto y carga los datos de ejemplo (restaurante de prueba `lacomanda`, demo «El Somarda» con fotos y ~7 meses de actividad).

### Compilar y servir todo desde el backend

```bash
npm run build   # instala, compila frontend y sirve backend/src desde frontend/dist
npm start       # http://localhost:3001
```

## Accesos de ejemplo (solo en desarrollo)

Con `NODE_ENV` distinto de `production` la cuenta de prueba tiene credenciales fijas:

| Acceso | URL | Credencial |
|---|---|---|
| Dueño | `/` o `/entrar` | `tecnara.grupo04@gmail.com` / `1234` |
| Cocina | `/r/lacomanda/cocina` | `cocina1234` |
| TPV | `/r/lacomanda/tpv` | `tpv1demo` · `tpv2demo` |

En producción, sin `CONTRASENA_DEMO` y `CLAVE_COCINA_DEMO`, esas credenciales son aleatorias (no se puede entrar a la cuenta de prueba).

## Rutas principales

| Ruta | Pantalla |
|---|---|
| `/` | Portada pública / login |
| `/entrar`, `/registro` | Acceso y alta de dueño |
| `/r/:rid/mesa/:n` | Carta y pedido de la mesa (alias `/mesa/:n` = `lacomanda`) |
| `/r/:rid/cocina` | Pantalla de cocina |
| `/r/:rid/tpv` | TPV, barra y sala |
| `/dueno/carta`, `/dueno/ajustes` | Editor de carta y ajustes del restaurante |
| Panel del dueño | Tras iniciar sesión |

## Variables de entorno

Todas son opcionales; la lista completa con descripciones está en `backend/.env.example`. Las más relevantes:

| Variable | Para qué |
|---|---|
| `PORT`, `DB_FILE` | Puerto (3001) y archivo SQLite (`data.db`). |
| `PUBLIC_URL` | URL pública para los QR y origen permitido anti-CSRF. |
| `NODE_ENV` | `production`: cookie `Secure`, HSTS y credenciales de prueba aleatorias. |
| `IA_API_KEY`, `IA_MODELO`, `IA_MODELO_VISION` | Clave y modelos de Groq (opcional). |
| `CORREO_PROVEEDOR`, `CORREO_API_KEY` | Envío real de correos del dueño por Brevo o Resend (opcional). |
| `CONTRASENA_DEMO`, `CLAVE_COCINA_DEMO`, `PERMITIR_REINICIO_DEMO` | Credenciales y reinicio de la demo en producción. |
| `LIMITE_*` | Límites por IP/minuto y por día. |

Hay `backend/.env.example` como plantilla; nunca se sube `backend/.env`.

## Tests y lint

```bash
cd backend  && npm test              # Vitest + supertest
cd frontend && npm test              # Vitest + Testing Library
cd frontend && npm run lint          # oxlint
cd frontend && npm run build         # Vite
```

Los tests del backend usan SQLite en memoria, desactivan la IA real y simulan `fetch` cuando aplica.

## Seguridad

- Contraseñas y códigos de puesto con `scrypt` y sal; comparación en tiempo constante.
- Sesión del dueño con cookie `HttpOnly`, `SameSite=Lax`, `Secure` en producción y token hasheado en la base.
- QR de mesa con token firmado (HMAC); sesiones de mesa con token propio y caducidad.
- Cabeceras CSP, X-Frame-Options, Referrer-Policy, COOP/CORP y HSTS en producción; comprobación de `Origin` en peticiones que cambian datos.
- Límites de peticiones por IP y por email, en memoria.
- La IA nunca decide avisos de alérgenos ni envía correos por su cuenta; el envío exige clic y confirmación del dueño.

## Documentación

- `backend/README.md` — arquitectura del backend, modelo de datos, contrato de la API y decisiones de seguridad.
- `doc/README.md` — índice de la documentación y qué leer según lo que busques.
- `doc/el-problema-y-la-solucion.md` y `doc/como-ver-la-demo.md` — qué resuelve y cómo verla paso a paso.
- `doc/arquitectura.md` — cómo está montada la aplicación.
- `doc/plan.md` — plan técnico detallado y contrato de la API.
- `doc/diseno.md` — sistema visual.
- `doc/trabajo/datos-demo.md` — datos detallados de la demo «El Somarda».
