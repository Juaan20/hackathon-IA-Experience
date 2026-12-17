// Etapa 9 (plan 17.3): el TPV (plano de sala, alertas de los clientes y cobro) y la comprobación del puesto.
// Reutiliza las mismas funciones que las rutas del jefe: solo cambia quién entra (código de TPV en X-Clave).
import { Router } from 'express';
import { datosNoValidos } from '../app.js';
import { exigirPuesto, exigirPuestoDeCabecera } from '../clave.js';
import { cobrar, leerCuenta } from '../cobros.js';
import { atenderLlamada, leerSala } from '../sala.js';
import { abrirMesa, cerrarMesa } from '../sesionesMesa.js';

const router = Router();

// Los middlewares se llaman dentro de cada ruta: por el ciclo de imports, al cargar este archivo aún pueden no existir.
const conTpv = (manejador) => (req, res, next) => exigirPuesto('tpv')(req, res, () => manejador(req, res, next));

const mesaDe = (req) => Number(req.params.n);
const idDe = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw datosNoValidos('El identificador no es válido.');
  return id;
};

// Cualquier tipo de puesto: comprueba el código y dice qué puesto es.
router.get('/puesto', (req, res, next) => exigirPuestoDeCabecera(req, res, () => res.json(req.puesto)));

router.get('/tpv/sala', conTpv((req, res) => res.json(leerSala(req.restaurante))));
router.get('/tpv/mesas/:n/cuenta', conTpv((req, res) => res.json(leerCuenta(req.restaurante, mesaDe(req)))));
router.post('/tpv/mesas/:n/cobrar', conTpv((req, res) =>
  res.status(201).json(cobrar(req.restaurante, mesaDe(req), req.body, new Date(), req.puesto))));
// Etapa 10 (plan 18): abrir y cerrar la mesa. Abrir una ya abierta devuelve esa (200).
router.post('/tpv/mesas/:n/abrir', conTpv((req, res) => {
  const { nueva, sesion } = abrirMesa(req.restaurante, mesaDe(req), { por: 'tpv', puesto: req.puesto });
  res.status(nueva ? 201 : 200).json(sesion);
}));
router.post('/tpv/mesas/:n/cerrar', conTpv((req, res) => res.json(cerrarMesa(req.restaurante, mesaDe(req)))));
router.patch('/tpv/llamadas/:id/atender', conTpv((req, res) => res.json(atenderLlamada(req.restaurante.id, idDe(req)))));

export default router;
