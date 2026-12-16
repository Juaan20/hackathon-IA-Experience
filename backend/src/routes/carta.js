import { Router } from 'express';
import QRCode from 'qrcode';
import { ErrorApi } from '../app.js';
import { iaConfigurada } from '../ia.js';
import { leerCarta } from '../restaurantes.js';

// req.restaurante lo pone app.js: el de /api/r/:rid o, sin :rid, el de la demo.
const router = Router();

router.get('/salud', (req, res) => res.json({ ok: true, ia: iaConfigurada() }));

router.get('/carta', (req, res) => res.json(leerCarta(req.restaurante)));

// La URL del QR solo depende del id del restaurante y del número de mesa: nunca cambia (decisión 18).
router.get('/mesas/:n/qr', async (req, res) => {
  const n = Number(req.params.n);
  if (!Number.isInteger(n) || n < 1 || n > req.restaurante.mesas) {
    throw new ErrorApi(404, 'mesa_no_existe', 'Esta mesa no existe. Pide ayuda al personal.');
  }
  const base = (process.env.PUBLIC_URL || 'http://localhost:5173').replace(/\/+$/, '');
  res.type('image/svg+xml').send(await QRCode.toString(`${base}/r/${req.restaurante.id}/mesa/${n}`, { type: 'svg' }));
});

export default router;
