import { Router } from 'express';
import QRCode from 'qrcode';
import { ALERGENOS, CODIGOS } from '../alergenos.js';
import { ErrorApi } from '../app.js';
import { leerPlatos, MESAS } from '../db.js';
import { iaConfigurada } from '../ia.js';

const router = Router();

router.get('/salud', (req, res) => res.json({ ok: true, ia: iaConfigurada() }));

router.get('/carta', (req, res) => {
  // Se eligen los campos uno a uno: coste_centimos nunca sale.
  const platos = leerPlatos().map((p) => ({
    id: p.id,
    nombre: p.nombre,
    categoria: p.categoria,
    descripcion: p.descripcion,
    precio_centimos: p.precio_centimos,
    ficha_revisada: p.ficha_revisada,
    ingredientes: p.ingredientes,
    alergenos: CODIGOS.filter((c) => p.ingredientes.some((i) => i.alergenos.includes(c))),
    trazas: p.trazas,
  }));
  res.json({ restaurante: 'La Comanda', mesas: MESAS, alergenos: ALERGENOS, platos });
});

router.get('/mesas/:n/qr', async (req, res) => {
  const n = Number(req.params.n);
  if (!Number.isInteger(n) || n < 1 || n > MESAS) {
    throw new ErrorApi(404, 'mesa_no_existe', 'Esta mesa no existe. Pide ayuda al personal.');
  }
  const base = (process.env.PUBLIC_URL || 'http://localhost:5173').replace(/\/+$/, '');
  res.type('image/svg+xml').send(await QRCode.toString(`${base}/mesa/${n}`, { type: 'svg' }));
});

export default router;
