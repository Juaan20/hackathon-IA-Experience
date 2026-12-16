import { Router } from 'express';
import { cuerpoObjeto, datosNoValidos } from '../app.js';
import { exigirClave } from '../clave.js';
import { sembrar } from '../seed.js';

const router = Router();

router.post('/demo/reiniciar', (req, res) => {
  exigirClave(req, res, () => {
    if (cuerpoObjeto(req.body).confirmar !== true) throw datosNoValidos('Falta confirmar el reinicio.');
    sembrar();
    res.json({ ok: true });
  });
});

export default router;
