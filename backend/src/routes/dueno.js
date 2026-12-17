// Etapa 5: ajustes y editor de carta del dueño. Todas con sesión (plan 7.1).
import { Router } from 'express';
import QRCode from 'qrcode';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from '../app.js';
import { DEMO } from '../db.js';
import { cargarDemo } from '../demo.js';
import { reinicioDemoDisponible } from '../reinicioDemo.js';
import { enlacesMesas, regenerarQr, rutaMesa } from '../mesaSegura.js';
import { cobrar, leerCuenta as leerCuentaMesa, leerCuentas } from '../cobros.js';
import { correoConfigurado } from '../correoConfig.js';
import { enviarCorreo, redactarCorreo } from '../correos.js';
import { duenoDeSesion, leerCuenta } from '../cuenta.js';
import { iaConfigurada } from '../ia.js';
import { permitirCorreo, permitirIA } from '../limite.js';
import { borrarFoto, borrarLogo, guardarFoto, guardarLogo } from '../fotos.js';
import { guardarMenuDia, leerMenuDia } from '../menuDia.js';
import { sugerirPlato } from '../sugerir.js';
import {
  actualizarRestaurante, crearCategoria, guardarPlato, guardarZonas, leerCartaDueno, leerRestaurante, marcarAgotado,
  renombrarCategoria,
} from '../restaurantes.js';
import { atenderLlamada, leerSala } from '../sala.js';
import { actualizarPuesto, borrarPuesto, crearPuesto, guardarClaveCocina, leerPuestos } from '../puestos.js';

const router = Router();

// Pone en req.dueno el dueño de la sesión; sin sesión, 401 sesion_no_valida.
router.use('/dueno', (req, res, next) => {
  req.dueno = duenoDeSesion(req);
  next();
});

const idDe = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw datosNoValidos('El identificador no es válido.');
  return id;
};

// Demo (solo desarrollo/demo y restaurante de prueba): recarga El Somarda con las horas de hoy,
// como `npm run demo`. Conserva cuenta, puestos, códigos y QR; no toca otros restaurantes.
router.post('/dueno/demo/reiniciar', (req, res) => {
  if (!reinicioDemoDisponible() || req.dueno.restaurante_id !== DEMO) {
    throw new ErrorApi(404, 'ruta_no_encontrada', 'Esa ruta no existe.');
  }
  if (cuerpoObjeto(req.body).confirmar !== true) throw datosNoValidos('Falta confirmar el reinicio.');
  cargarDemo();
  res.json({ ok: true });
});

router.put('/dueno/restaurante', (req, res) => {
  actualizarRestaurante(req.dueno.restaurante_id, req.body);
  res.json(leerCuenta(req.dueno.id));
});

router.put('/dueno/restaurante/logo', (req, res) => {
  guardarLogo(req.dueno.restaurante_id, req.body);
  res.json(leerCuenta(req.dueno.id));
});

router.delete('/dueno/restaurante/logo', (req, res) => {
  borrarLogo(req.dueno.restaurante_id);
  res.json(leerCuenta(req.dueno.id));
});

// F31: zonas del plano de sala.
router.put('/dueno/zonas', (req, res) => {
  guardarZonas(req.dueno.restaurante_id, req.body);
  res.json(leerCuenta(req.dueno.id));
});

// Compatibilidad (etapa 9): cambia el código de todos los puestos de cocina.
router.put('/dueno/clave-cocina', async (req, res) => {
  await guardarClaveCocina(req.dueno.restaurante_id, req.body);
  res.json({ ok: true });
});

// Etapa 9 (plan 17.3): puestos de trabajo (TPV, cocina y barra) con su código.
router.get('/dueno/puestos', (req, res) => res.json({ puestos: leerPuestos(req.dueno.restaurante_id) }));
router.post('/dueno/puestos', async (req, res) => res.status(201).json(await crearPuesto(req.dueno.restaurante_id, req.body)));
router.put('/dueno/puestos/:id', async (req, res) => res.json(await actualizarPuesto(req.dueno.restaurante_id, idDe(req), req.body)));
router.delete('/dueno/puestos/:id', (req, res) => res.json(borrarPuesto(req.dueno.restaurante_id, idDe(req))));

router.get('/dueno/carta', (req, res) => res.json(leerCartaDueno(leerRestaurante(req.dueno.restaurante_id))));

router.post('/dueno/categorias', (req, res) => res.status(201).json(crearCategoria(req.dueno.restaurante_id, req.body)));
router.put('/dueno/categorias/:id', (req, res) => res.json(renombrarCategoria(req.dueno.restaurante_id, idDe(req), req.body)));

router.post('/dueno/platos', (req, res) => res.status(201).json(guardarPlato(req.dueno.restaurante_id, req.body)));
router.put('/dueno/platos/:id', (req, res) => res.json(guardarPlato(req.dueno.restaurante_id, req.body, idDe(req))));
// F29
router.put('/dueno/platos/:id/agotado', (req, res) => res.json(marcarAgotado(req.dueno.restaurante_id, idDe(req), req.body)));

// Etapa 7 (F37 y F38): foto del plato y propuesta de ingredientes con IA o recetario.
const platoDelDuenoPorId = (req) => leerCartaDueno(leerRestaurante(req.dueno.restaurante_id)).platos.find((p) => p.id === idDe(req));
router.put('/dueno/platos/:id/foto', (req, res) => {
  guardarFoto(req.dueno.restaurante_id, idDe(req), req.body);
  res.json(platoDelDuenoPorId(req));
});
router.delete('/dueno/platos/:id/foto', (req, res) => {
  borrarFoto(req.dueno.restaurante_id, idDe(req));
  res.json(platoDelDuenoPorId(req));
});
router.post('/dueno/platos/sugerir', async (req, res) => {
  const usarIA = iaConfigurada() && permitirIA(req);
  res.json(await sugerirPlato(req.body, { usarIA }));
});

// F33
router.get('/dueno/menu-dia', (req, res) => res.json(leerMenuDia(req.dueno.restaurante_id)));
router.put('/dueno/menu-dia', (req, res) => res.json(guardarMenuDia(req.dueno.restaurante_id, req.body)));

// F31 y F34: plano de sala y llamadas.
router.get('/dueno/sala', (req, res) => res.json(leerSala(leerRestaurante(req.dueno.restaurante_id))));
router.patch('/dueno/llamadas/:id/atender', (req, res) => res.json(atenderLlamada(req.dueno.restaurante_id, idDe(req))));

// Etapa 8 (plan 15): QR de mesa con su token secreto, enlaces para abrir cada mesa y regenerar los QR.
router.get('/dueno/mesas/enlaces', (req, res) => res.json({ mesas: enlacesMesas(leerRestaurante(req.dueno.restaurante_id)) }));
router.get('/dueno/mesas/:n/qr', async (req, res) => {
  const restaurante = leerRestaurante(req.dueno.restaurante_id);
  const n = Number(req.params.n);
  if (!Number.isInteger(n) || n < 1 || n > restaurante.mesas) {
    throw new ErrorApi(404, 'mesa_no_existe', 'Esta mesa no existe.');
  }
  const base = (process.env.PUBLIC_URL || 'http://localhost:5173').replace(/\/+$/, '');
  // Con sesión y sin caché compartida: el QR lleva el token de la mesa.
  res.set('Cache-Control', 'private, no-store').type('image/svg+xml')
    .send(await QRCode.toString(`${base}${rutaMesa(restaurante.id, n)}`, { type: 'svg' }));
});
router.post('/dueno/mesas/regenerar-qr', (req, res) => {
  regenerarQr(req.dueno.restaurante_id);
  res.json({ ok: true });
});

// F25: cuenta de la mesa y cobro ligero.
const mesaDe = (req) => Number(req.params.n);
router.get('/dueno/cuentas', (req, res) => res.json({ cuentas: leerCuentas(leerRestaurante(req.dueno.restaurante_id)) }));
router.get('/dueno/mesas/:n/cuenta', (req, res) => res.json(leerCuentaMesa(leerRestaurante(req.dueno.restaurante_id), mesaDe(req))));
router.post('/dueno/mesas/:n/cobrar', (req, res) =>
  res.status(201).json(cobrar(leerRestaurante(req.dueno.restaurante_id), mesaDe(req), req.body)));

// F23: borrador de correo. Nunca se envía desde aquí.
router.post('/dueno/correos/borrador', async (req, res) => {
  const { nombre } = leerRestaurante(req.dueno.restaurante_id);
  const usarIA = iaConfigurada() && permitirIA(req);
  res.json(await redactarCorreo(req.body, { restaurante: nombre, usarIA }));
});

// Envío real de correo: solo con proveedor configurado, sesión de dueño y confirmación explícita.
// Límites por IP y minuto y por restaurante y día (en memoria; se reinician con el servidor).
const correosDelDia = new Map();
const hoyMadrid = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const limiteDiario = () => {
  const valor = process.env.LIMITE_CORREOS_POR_DIA?.trim();
  const n = Number(valor);
  return valor && Number.isFinite(n) ? n : 20;
};
router.post('/dueno/correos/enviar', async (req, res) => {
  if (!correoConfigurado()) throw new ErrorApi(404, 'ruta_no_encontrada', 'Esa ruta no existe.');
  if (!permitirCorreo(req)) throw new ErrorApi(429, 'demasiados_envios', 'Demasiados envíos seguidos. Espera un minuto.');
  const claveDia = `${req.dueno.restaurante_id}|${hoyMadrid()}`;
  const maximo = limiteDiario();
  if (maximo > 0 && (correosDelDia.get(claveDia) ?? 0) >= maximo) {
    throw new ErrorApi(429, 'demasiados_envios', 'Se ha alcanzado el límite de correos de hoy.');
  }
  // El remitente es el email del dueño que ha iniciado sesión; el nombre, el de su restaurante.
  const { nombre } = leerRestaurante(req.dueno.restaurante_id);
  const enviado = await enviarCorreo(req.body, { remitente: req.dueno.email, nombre });
  correosDelDia.set(claveDia, (correosDelDia.get(claveDia) ?? 0) + 1);
  res.json(enviado);
});

export default router;
