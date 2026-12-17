import { Router } from 'express';
import { exigirPuesto } from '../clave.js';
import { cambiarEstado, cambiarEstadoBarra, marcarAvisoVisto, pedidosDeBarra, pedidosDeCocina } from '../pedidos.js';

const router = Router();

// exigirPuesto se llama dentro de cada ruta: por el ciclo de imports, al cargar este archivo aún puede no existir.
// Etapa 9: cocina solo acepta códigos de cocina. La barra, los de barra y los del TPV: el TPV lleva la barra (plan 17.4).
const conPuesto = (tipo) => (manejador) => (req, res, next) => exigirPuesto(tipo)(req, res, () => manejador(req, res, next));
const conClave = conPuesto('cocina');
const conClaveBarra = conPuesto('tpv'); // plan 17.4: no hay puesto de barra; la barra se lleva desde el TPV

// Solo los pedidos del restaurante de la ruta: uno de otro restaurante da 404.
router.get('/cocina/pedidos', conClave((req, res) => res.json({ pedidos: pedidosDeCocina(req.restaurante.id) })));
router.post('/cocina/pedidos/:codigo/aviso-visto', conClave((req, res) =>
  res.json(marcarAvisoVisto(req.params.codigo, req.restaurante.id))));
router.patch('/cocina/pedidos/:codigo', conClave((req, res) =>
  res.json(cambiarEstado(req.params.codigo, req.body, req.restaurante.id))));

// F32: barra, con su propio código (etapa 9).
router.get('/barra/pedidos', conClaveBarra((req, res) => res.json({ pedidos: pedidosDeBarra(req.restaurante.id) })));
router.post('/barra/pedidos/:codigo/aviso-visto', conClaveBarra((req, res) =>
  res.json(marcarAvisoVisto(req.params.codigo, req.restaurante.id, new Date(), 'barra'))));
router.patch('/barra/pedidos/:codigo', conClaveBarra((req, res) =>
  res.json(cambiarEstadoBarra(req.params.codigo, req.body, req.restaurante.id))));

export default router;
