import { Router } from 'express';
import { exigirClave } from '../clave.js';
import { cambiarEstado, marcarAvisoVisto, pedidosDeCocina } from '../pedidos.js';

const router = Router();

// exigirClave se llama dentro de cada ruta: por el ciclo de imports, al cargar este archivo aún puede no existir.
const conClave = (manejador) => (req, res, next) => exigirClave(req, res, () => manejador(req, res, next));

// Solo los pedidos del restaurante de la ruta: uno de otro restaurante da 404.
router.get('/cocina/pedidos', conClave((req, res) => res.json({ pedidos: pedidosDeCocina(req.restaurante.id) })));
router.post('/cocina/pedidos/:codigo/aviso-visto', conClave((req, res) =>
  res.json(marcarAvisoVisto(req.params.codigo, req.restaurante.id))));
router.patch('/cocina/pedidos/:codigo', conClave((req, res) =>
  res.json(cambiarEstado(req.params.codigo, req.body, req.restaurante.id))));

export default router;
