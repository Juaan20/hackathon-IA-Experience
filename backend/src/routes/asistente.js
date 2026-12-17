import { Router } from 'express';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from '../app.js';
import { responder } from '../asistente.js';
import { iaConfigurada } from '../ia.js';
import { permitirIA } from '../limite.js';
import { db } from '../db.js';

const router = Router();

router.post('/asistente', async (req, res) => {
  const { pregunta, plato_id = null, sin_ia = false, idioma } = cuerpoObjeto(req.body);
  if (typeof pregunta !== 'string' || !pregunta.trim() || pregunta.length > 300) {
    throw datosNoValidos('La pregunta debe tener de 1 a 300 caracteres.');
  }
  if (typeof sin_ia !== 'boolean' || (plato_id !== null && !Number.isInteger(plato_id))) {
    throw datosNoValidos('Los datos de la pregunta no son válidos.');
  }
  if (idioma !== undefined && idioma !== 'es' && idioma !== 'en') {
    throw datosNoValidos('El idioma debe ser "es" o "en".');
  }
  const restauranteId = req.restaurante.id;
  if (plato_id !== null && !db.prepare('SELECT 1 FROM platos WHERE id = ? AND restaurante_id = ?').get(plato_id, restauranteId)) {
    throw new ErrorApi(404, 'plato_no_existe', 'Ese plato no está en la carta.');
  }
  const usarIA = !sin_ia && iaConfigurada() && permitirIA(req);
  res.json(await responder({ pregunta, plato_id, sin_ia: !usarIA, restauranteId, idiomaPreferido: idioma ?? null }));
});

export default router;
