// F34: lo que ve quien tiene el QR de la mesa: el pedido de hoy y los botones de llamada. Sin notas ni alergias.
// Etapa 8: las llamadas tienen límite por IP. Etapa 10 (plan 18): el QR (X-Mesa) solo sirve para unirse a la mesa
// abierta; «La mesa» y las llamadas exigen el token de sesión (X-Sesion).
import { Router } from 'express';
import { ErrorApi } from '../app.js';
import { permitirLlamada } from '../limite.js';
import { crearLlamada, leerPedidoMesa } from '../sala.js';
import { exigirSesion, unirse } from '../sesionesMesa.js';

const router = Router();
const mesaDe = (req) => Number(req.params.n);

router.post('/mesas/:n/unirse', (req, res) => res.status(201).json(unirse(req, mesaDe(req))));
// Mirar «La mesa» no cuenta como actividad (la pantalla la consulta sola): solo unirse, pedir y llamar.
router.get('/mesas/:n/pedido', (req, res) => {
  exigirSesion(req, mesaDe(req), { actividad: false });
  res.json(leerPedidoMesa(req.restaurante, mesaDe(req)));
});
router.post('/mesas/:n/llamadas', (req, res) => {
  exigirSesion(req, mesaDe(req));
  if (!permitirLlamada(req)) throw new ErrorApi(429, 'demasiados_intentos', 'Ya has avisado varias veces. Espera un minuto.');
  const { nueva, llamada } = crearLlamada(req.restaurante, mesaDe(req), req.body);
  res.status(nueva ? 201 : 200).json(llamada);
});

export default router;
