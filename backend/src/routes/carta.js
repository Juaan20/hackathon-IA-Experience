import { Router } from 'express';
import QRCode from 'qrcode';
import { ALERGENOS, CODIGOS } from '../alergenos.js';
import { ErrorApi } from '../app.js';
import { db, DEMO, leerPlatos, MESAS } from '../db.js';
import { iaConfigurada } from '../ia.js';
import { imagenDe } from '../seed.js';

const router = Router();

router.get('/salud', (req, res) => res.json({ ok: true, ia: iaConfigurada() }));

router.get('/carta', (req, res) => {
  // Se eligen los campos uno a uno: coste_centimos nunca sale.
  const platos = leerPlatos().map((p) => ({
    id: p.id,
    nombre: p.nombre,
    categoria_id: p.categoria_id,
    imagen: imagenDe(p),
    descripcion: p.descripcion,
    precio_centimos: p.precio_centimos,
    ficha_revisada: p.ficha_revisada,
    ingredientes: p.ingredientes,
    alergenos: CODIGOS.filter((c) => p.ingredientes.some((i) => i.alergenos.includes(c))),
    trazas: p.trazas,
  }));
  const restaurante = db.prepare('SELECT id, nombre, mesas FROM restaurantes WHERE id = ?').get(DEMO);
  // Solo las categorías con algún plato, en su orden (plan 7.3).
  const categorias = db
    .prepare('SELECT id, nombre, orden FROM categorias WHERE restaurante_id = ? ORDER BY orden, id')
    .all(DEMO)
    .filter((c) => platos.some((p) => p.categoria_id === c.id));
  res.json({
    restaurante_id: restaurante.id,
    restaurante: restaurante.nombre,
    mesas: restaurante.mesas,
    alergenos: ALERGENOS,
    categorias,
    platos,
  });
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
