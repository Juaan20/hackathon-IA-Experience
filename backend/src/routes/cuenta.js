// Etapa 5: registro, login, logout y cuenta (plan 7.1).
import { Router } from 'express';
import { ErrorApi, cuerpoObjeto } from '../app.js';
import { COOKIE, cerrarSesion, duenoDeSesion, entrar, leerCuenta, opcionesCookie, registrar } from '../cuenta.js';
import { crearLimite } from '../limite.js';

const router = Router();

// Registro y login comparten 5 intentos por minuto e IP.
const permitirIntento = crearLimite(() => 5);
const conLimite = (req) => {
  if (!permitirIntento(req)) throw new ErrorApi(429, 'demasiados_intentos', 'Demasiados intentos. Espera un minuto.');
};

router.post('/cuenta/registro', (req, res) => {
  conLimite(req);
  const { cuenta, token } = registrar(cuerpoObjeto(req.body));
  res.cookie(COOKIE, token, opcionesCookie()).status(201).json(cuenta);
});

router.post('/cuenta/entrar', (req, res) => {
  conLimite(req);
  const { cuenta, token } = entrar(cuerpoObjeto(req.body));
  res.cookie(COOKIE, token, opcionesCookie()).json(cuenta);
});

router.post('/cuenta/salir', (req, res) => {
  duenoDeSesion(req);
  cerrarSesion(req);
  res.clearCookie(COOKIE, opcionesCookie()).json({ ok: true }); // Express 5 ignora maxAge al borrar
});

router.get('/cuenta', (req, res) => res.json(leerCuenta(duenoDeSesion(req).id)));

export default router;
