# Plan del backend · seguimiento

> Documento vivo. Se marca aquí lo que se va haciendo; lo que cambie en el contrato se cambia primero en `docs/plan.md` (regla del `CLAUDE.md`).
> Referencia: `docs/plan.md`, secciones 5 (datos), 6 (reglas), 7 (API), 8 (estructura y tests) y 9 (hitos).

**Leyenda:** `[ ]` pendiente · `[~]` en curso · `[x]` hecho y probado · `[!]` bloqueado (anótalo abajo)

## 0. Antes de empezar

- [ ] M0: plan aprobado por el equipo (`docs/plan.md`)
- [ ] Decisión 9: quién pone la clave de IA (Groq por defecto). Responsable: ____
- [ ] Decisión 10: cuenta de Railway verificada en `railway.com/verify`. Responsable: ____
- [ ] Decisiones 1 a 4 y 11 a 12 confirmadas (sección "Decisiones pendientes" de `plan.md`)
- [ ] Lanzar `/construir únicamente la etapa 1 de docs/plan.md` (lo lanza una sola persona)

## 1. Estructura y configuración

Según `plan.md` sección 8.

- [x] `backend/package.json` (express, qrcode; dev: vitest, supertest; engines Node `>=24`)
- [x] `backend/.env.example` (sin valores reales)
- [x] `backend/vitest.config.js` (`DB_FILE=:memory:`, `CLAVE_PERSONAL` de prueba, sin `IA_API_KEY`)
- [x] `backend/src/index.js` (escucha en `PORT`, por defecto 3001)
- [x] `backend/src/app.js` (rutas, errores en JSON, sirve `../frontend/dist` si existe)
- [~] Raíz `package.json` con `build` y `start` para el despliegue

## 2. Base de datos y datos de ejemplo

- [x] `src/db.js`: tablas `platos`, `ingredientes`, `pedidos`, `lineas` (sección 5)
- [x] `src/alergenos.js`: los 14 códigos, nombres y diccionario
- [x] `src/seed.js`: 20 platos con ids fijos (sección 5, tabla de platos)
- [x] Seed: histórico de 56 días, sin números aleatorios
- [x] Seed: 11 pedidos de hoy con `enviado_en` relativo a "ahora" (recibe la hora como parámetro)
- [x] Seed: `platos` vacía al arrancar → se ejecuta; si no, no se toca
- [ ] Revisión de las fichas del seed por B (ingredientes, alérgenos y trazas)

## 3. Reglas de negocio

- [x] `src/notas.js` (6.1): normalización, alérgenos, modificaciones, `sin_entender`, palabras de alergia
- [x] `src/decidir.js` (6.2): activos, avisos en orden `ingrediente` → `trazas` → `no_consta`, `alergia_sin_identificar`, `requiere_aviso`, `revisar`
- [x] `src/ia.js` (6.3): `pedirJson`, nunca lanza, 3,5 s, unión sin duplicados, `modo` "ia" solo si responde bien
- [x] `src/asistente.js` (6.4): plantillas y tipos `alergenos`, `ficha`, `lista`, `no_consta`
- [x] `src/pedidos.js`: guardar, leer, transiciones y forma del objeto Pedido (sección 7.2)
- [x] `src/clave.js`: comprueba `X-Clave`; en producción exige 12 caracteres o más

## 4. API (sección 7)

Etapa 1 (núcleo):

- [x] GET `/api/salud`
- [x] GET `/api/carta` (sin `coste`)
- [x] GET `/api/mesas/:n/qr` (SVG)
- [x] POST `/api/asistente`
- [x] POST `/api/pedidos`
- [x] PUT `/api/pedidos/:codigo/correcciones`
- [x] POST `/api/pedidos/:codigo/confirmar`
- [x] GET `/api/pedidos/:codigo`
- [x] GET `/api/cocina/pedidos` (con clave)
- [x] POST `/api/cocina/pedidos/:codigo/aviso-visto` (con clave)
- [x] PATCH `/api/cocina/pedidos/:codigo` (con clave)
- [x] POST `/api/demo/reiniciar` (con clave)
- [x] Rutas `/api` desconocidas devuelven 404 en JSON

Etapas posteriores (no tocar hasta M4):

- [ ] Etapa 2: GET `/api/panel`
- [ ] Etapa 3: POST `/api/panel/chat`
- [ ] Etapa 4: GET `/api/panel/prevision`

## 5. Tests (sección 8 de `plan.md`)

Etapa 1:

- [x] T1. La nota de la demo da exactamente el Pedido de 7.3
- [x] T2. "Sin queso" con leche marcada en la Hamburguesa mantiene el aviso
- [x] T3. "No soy alérgico al gluten" se puede corregir; llega a cocina con `revisar: true`
- [x] T4. Corregir un alérgeno marcado da 409 y el aviso sigue
- [x] T5. Tarta del día con una alergia activa da `no_consta`
- [x] T6. La alergia de una línea avisa en otra línea de la misma ronda
- [x] T7. Todas las transiciones de 7.2 (incluidos los 409 y las repeticiones)
- [x] T8. Rutas con clave dan 401 sin ella; la carta no contiene `coste`
- [x] T9. Con `ia.js` simulado: fallo o cero alérgenos mantienen el choque; `sin_ia: true` no llama a la IA
- [x] T10. Preguntas Q1 a Q14 (6.5), sin IA
- [x] T11. Las 10 filas de ejemplos de 6.1 y "nunca"/"tampoco" sueltos dan `revisar: true`
- [x] T12. Horas del seed: a las 08:00 y a las 14:00 (Madrid), ningún `enviado_en` es futuro
- [x] T13. Orden de cocina: aviso sin ver primero; después, aviso visto
- [x] T14. Segunda ronda: `alergenos_marcados` sin nota da aviso en Gambas y conserva los dos en `alergenos_activos`
- [x] T15. Anulados: no salen en `GET /api/cocina/pedidos`, sí en `GET /api/pedidos/:codigo`

Etapas 2 a 4 (cuando toque):

- [ ] T10 (parte de la comprobación del seed del panel)
- [ ] Panel, chatbot y previsión: tests de la sección 6.6

## 6. Hitos del backend

| Hito | Qué significa para el back | Estado |
|---|---|---|
| M1 | Cuenta de Railway verificada y clave de IA conseguida (o descartada) | [ ] |
| M2 | Etapa 1 construida con sus tests (T1 a T15) en verde | [ ] |
| M3 | Guion 0:00-2:00 en local, sin mock. Objetivo: hoy | [ ] |
| M4 | Núcleo desplegado, tests en verde, probado sin clave. Límite: jueves 17, 10:00 | [ ] |
| M5 | Panel (etapa 2) desplegado | [ ] |
| M6 | Chatbot (etapa 3) | [ ] |
| M7 | Previsión (etapa 4) | [ ] |
| M8 | Congelado: reinicio, ensayos y QR impresos | [ ] |

## 7. Bloqueos

Anótalos aquí con fecha. Si no hay bloqueos, dejar vacío.

- _(vacío)_

## 8. Registro de cambios

Una línea por cambio importante: fecha, qué cambió y por qué.

- 2026-12-16 · Creado el plan de seguimiento del backend a partir de `docs/plan.md`.
- 2026-12-16 · Etapa 1 del back escrita: 52 tests en verde con Node 24.24.0 y rutas probadas con curl. Sin probar: Groq real y build de despliegue. Commit en back/etapa-1, pendiente de PR.
- 2026-12-16 · Etapa 5 del back (B1-B6 y B8) en la rama local `back/etapa-5`: cuentas, sesiones, clave de cocina por restaurante, rutas `/api/r/:rid`, QR estables y editor mínimo. 213 tests en verde con Node 24.24.0 y flujo probado de punta a punta con un servidor real. Sin subir.
