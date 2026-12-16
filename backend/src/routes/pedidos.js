import { Router } from 'express';
import { iaConfigurada } from '../ia.js';
import { permitirIA } from '../limite.js';
import { confirmarPedido, corregirPedido, crearPedido, leerPedido } from '../pedidos.js';

const router = Router();

router.post('/pedidos', async (req, res) => {
  const usarIA = req.body?.sin_ia !== true && iaConfigurada() && permitirIA(req);
  res.status(201).json(await crearPedido(req.body, new Date(), { usarIA, restaurante: req.restaurante }));
});
router.put('/pedidos/:codigo/correcciones', (req, res) => res.json(corregirPedido(req.params.codigo, req.body)));
router.post('/pedidos/:codigo/confirmar', (req, res) => res.json(confirmarPedido(req.params.codigo, req.body)));
router.get('/pedidos/:codigo', (req, res) => res.json(leerPedido(req.params.codigo)));

export default router;
