import { Router } from 'express';
import { confirmarPedido, corregirPedido, crearPedido, leerPedido } from '../pedidos.js';

const router = Router();

router.post('/pedidos', async (req, res) => res.status(201).json(await crearPedido(req.body)));
router.put('/pedidos/:codigo/correcciones', (req, res) => res.json(corregirPedido(req.params.codigo, req.body)));
router.post('/pedidos/:codigo/confirmar', (req, res) => res.json(confirmarPedido(req.params.codigo, req.body)));
router.get('/pedidos/:codigo', (req, res) => res.json(leerPedido(req.params.codigo)));

export default router;
