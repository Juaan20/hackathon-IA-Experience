import { Router } from 'express';
import { cuerpoObjeto, datosNoValidos } from '../app.js';
import { exigirClave } from '../clave.js';
import { responderChat } from '../chat.js';
import { iaConfigurada } from '../ia.js';
import { permitirIA } from '../limite.js';
import { leerPanel, leerPrevision } from '../panel.js';

const router = Router();

const conClave = (manejador) => async (req, res, next) => {
  try {
    exigirClave(req, res, () => {});
    await manejador(req, res);
  } catch (error) {
    next(error);
  }
};

router.get('/panel', conClave((req, res) => {
  const { dia_semana, orden = 'margen_total' } = req.query;
  let dia = null;
  if (dia_semana !== undefined) {
    if (!/^\d$/.test(String(dia_semana))) throw datosNoValidos('Ese día de la semana no es válido.');
    dia = Number(dia_semana);
    if (dia > 6) throw datosNoValidos('Ese día de la semana no es válido.');
  }
  res.json(leerPanel({ dia_semana: dia, orden: String(orden) }));
}));

router.post('/panel/chat', conClave(async (req, res) => {
  const { pregunta, sin_ia = false } = cuerpoObjeto(req.body);
  if (typeof pregunta !== 'string' || !pregunta.trim() || pregunta.length > 300) {
    throw datosNoValidos('La pregunta debe tener de 1 a 300 caracteres.');
  }
  if (typeof sin_ia !== 'boolean') throw datosNoValidos('Los datos de la pregunta no son válidos.');
  const usarIA = !sin_ia && iaConfigurada() && permitirIA(req);
  res.json(await responderChat({ pregunta, sinIa: !usarIA }));
}));

router.get('/panel/prevision', conClave((req, res) => {
  const { fecha } = req.query;
  if (fecha !== undefined && typeof fecha !== 'string') throw datosNoValidos('La fecha no es válida.');
  res.json(leerPrevision(fecha ?? null));
}));

export default router;
