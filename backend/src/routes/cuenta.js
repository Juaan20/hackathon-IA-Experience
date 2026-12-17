// Etapa 5: registro, login, logout y cuenta (plan 7.1). Etapa 8: límites separados y login por email.
import { Router } from 'express';
import { ErrorApi, cuerpoObjeto } from '../app.js';
import { COOKIE, cerrarSesion, duenoDeSesion, entrar, leerCuenta, opcionesCookie, registrar } from '../cuenta.js';
import { crearLimite } from '../limite.js';

const router = Router();

// 5 intentos por minuto e IP, por separado para registro y login. El login además cuenta por email:
// así, aunque alguien cambie de IP, no puede probar contraseñas de una cuenta más de 5 veces por minuto.
const permitirRegistro = crearLimite(() => 5);
const permitirLogin = crearLimite(() => 5);
const porEmail = () => {
  const n = Number(process.env.LIMITE_LOGIN_EMAIL_POR_MINUTO);
  return Number.isFinite(n) && n > 0 ? n : 5;
};
const permitirLoginEmail = crearLimite(porEmail, (req) => `email:${String(req.body?.email ?? '').trim().toLowerCase()}`);
const demasiados = () => new ErrorApi(429, 'demasiados_intentos', 'Demasiados intentos. Espera un minuto.');

router.post('/cuenta/registro', (req, res) => {
  if (!permitirRegistro(req)) throw demasiados();
  const { cuenta, token } = registrar(cuerpoObjeto(req.body));
  res.cookie(COOKIE, token, opcionesCookie(req)).status(201).json(cuenta);
});

router.post('/cuenta/entrar', async (req, res) => {
  if (!permitirLogin(req) || !permitirLoginEmail(req)) throw demasiados();
  const { cuenta, token } = await entrar(cuerpoObjeto(req.body));
  res.cookie(COOKIE, token, opcionesCookie(req)).json(cuenta);
});

router.post('/cuenta/salir', (req, res) => {
  duenoDeSesion(req);
  cerrarSesion(req);
  res.clearCookie(COOKIE, opcionesCookie(req)).json({ ok: true }); // Express 5 ignora maxAge al borrar
});

router.get('/cuenta', (req, res) => res.json(leerCuenta(duenoDeSesion(req).id)));

export default router;
