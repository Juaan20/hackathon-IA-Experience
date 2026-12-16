// Etapa 5: ajustes y editor de carta del dueño. Todas con sesión (plan 7.1).
import { Router } from 'express';
import { datosNoValidos } from '../app.js';
import { redactarCorreo } from '../correos.js';
import { duenoDeSesion, leerCuenta } from '../cuenta.js';
import { iaConfigurada } from '../ia.js';
import { permitirIA } from '../limite.js';
import {
  actualizarRestaurante, crearCategoria, guardarClaveCocina, guardarPlato, leerCartaDueno, leerRestaurante, renombrarCategoria,
} from '../restaurantes.js';

const router = Router();

// Pone en req.dueno el dueño de la sesión; sin sesión, 401 sesion_no_valida.
router.use('/dueno', (req, res, next) => {
  req.dueno = duenoDeSesion(req);
  next();
});

const idDe = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw datosNoValidos('El identificador no es válido.');
  return id;
};

router.put('/dueno/restaurante', (req, res) => {
  actualizarRestaurante(req.dueno.restaurante_id, req.body);
  res.json(leerCuenta(req.dueno.id));
});

router.put('/dueno/clave-cocina', (req, res) => {
  guardarClaveCocina(req.dueno.restaurante_id, req.body);
  res.json({ ok: true });
});

router.get('/dueno/carta', (req, res) => res.json(leerCartaDueno(leerRestaurante(req.dueno.restaurante_id))));

router.post('/dueno/categorias', (req, res) => res.status(201).json(crearCategoria(req.dueno.restaurante_id, req.body)));
router.put('/dueno/categorias/:id', (req, res) => res.json(renombrarCategoria(req.dueno.restaurante_id, idDe(req), req.body)));

router.post('/dueno/platos', (req, res) => res.status(201).json(guardarPlato(req.dueno.restaurante_id, req.body)));
router.put('/dueno/platos/:id', (req, res) => res.json(guardarPlato(req.dueno.restaurante_id, req.body, idDe(req))));

// F23: borrador de correo. Nunca se envía desde aquí.
router.post('/dueno/correos/borrador', async (req, res) => {
  const { nombre } = leerRestaurante(req.dueno.restaurante_id);
  const usarIA = iaConfigurada() && permitirIA(req);
  res.json(await redactarCorreo(req.body, { restaurante: nombre, usarIA }));
});

export default router;
