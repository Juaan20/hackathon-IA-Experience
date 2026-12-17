import { Router } from 'express';
import QRCode from 'qrcode';
import { leerFoto, leerLogo } from '../fotos.js';
import { iaConfigurada } from '../ia.js';
import { leerCarta } from '../restaurantes.js';

// req.restaurante lo pone app.js: el de /api/r/:rid o, sin :rid, el de la demo.
const router = Router();

router.get('/salud', (req, res) => res.json({ ok: true, ia: iaConfigurada() }));

router.get('/carta', (req, res) => res.json(leerCarta(req.restaurante)));

// Etapa 7: foto del plato. La URL lleva la versión (?v=), así que puede guardarse en caché un año.
router.get('/platos/:id/foto', (req, res) => {
  const { tipo, datos } = leerFoto(req.restaurante.id, Number(req.params.id));
  res.set('Cache-Control', 'public, max-age=31536000, immutable').type(tipo).send(Buffer.from(datos));
});

router.get('/logo', (req, res) => {
  const { tipo, datos } = leerLogo(req.restaurante.id);
  res.set('Cache-Control', 'public, max-age=31536000, immutable').type(tipo).send(Buffer.from(datos));
});

const base = () => (process.env.PUBLIC_URL || 'http://localhost:5173').replace(/\/+$/, '');
const enviarQr = async (res, url) => res.type('image/svg+xml').send(await QRCode.toString(url, { type: 'svg' }));

// Etapa 8: los QR de mesa llevan su token secreto, así que ya no son públicos (GET /api/dueno/mesas/:n/qr).

// QR del enlace de cocina, que es siempre el mismo. No es secreto: la cocina pide su contraseña.
router.get('/cocina/qr', (req, res) => enviarQr(res, `${base()}/r/${req.restaurante.id}/cocina`));

export default router;
