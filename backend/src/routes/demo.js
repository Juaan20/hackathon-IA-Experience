import { Router } from 'express';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from '../app.js';
import { exigirClave } from '../clave.js';
import { reinicioDemoDisponible } from '../reinicioDemo.js';
import { sembrar } from '../seed.js';

const router = Router();

// Borra y vuelve a crear los datos del restaurante de prueba. Etapa 8: en producción no existe
// salvo que se pida con PERMITIR_REINICIO_DEMO=1 (cualquiera con la contraseña de cocina podría vaciarlo).
router.post('/demo/reiniciar', (req, res) => {
  if (!reinicioDemoDisponible()) {
    throw new ErrorApi(404, 'ruta_no_encontrada', 'Esa ruta no existe.');
  }
  return exigirClave(req, res, () => {
    if (cuerpoObjeto(req.body).confirmar !== true) throw datosNoValidos('Falta confirmar el reinicio.');
    sembrar();
    res.json({ ok: true });
  });
});

export default router;
