import { Router } from 'express';
import { ErrorApi } from '../app.js';
import { iaConfigurada } from '../ia.js';
import { permitirIA, permitirPedido } from '../limite.js';
import { confirmarPedido, corregirPedido, crearPedido, leerPedido } from '../pedidos.js';
import { exigirSesion } from '../sesionesMesa.js';

const router = Router();

// Etapa 8: con límite por IP. Etapa 10: solo con la sesión abierta de la mesa (cabecera X-Sesion).
// El resto va por el código UUID del pedido.
router.post('/pedidos', async (req, res) => {
  if (!permitirPedido(req)) throw new ErrorApi(429, 'demasiados_intentos', 'Demasiados pedidos seguidos. Espera un minuto.');
  exigirSesion(req, req.body?.mesa);
  const usarIA = req.body?.sin_ia !== true && iaConfigurada() && permitirIA(req);
  res.status(201).json(await crearPedido(req.body, new Date(), { usarIA, restaurante: req.restaurante }));
});
router.put('/pedidos/:codigo/correcciones', (req, res) => res.json(corregirPedido(req.params.codigo, req.body)));
router.post('/pedidos/:codigo/confirmar', (req, res) => res.json(confirmarPedido(req.params.codigo, req.body)));
router.get('/pedidos/:codigo', (req, res) => res.json(leerPedido(req.params.codigo)));

export default router;
