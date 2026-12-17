// Envío real de correos del dueño: apagado sin proveedor, con confirmación, validación, límites y respaldo.
import supertest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, entrarDemo, otraIp, cookieDe } = await import('./ayuda.js');

const RUTA = '/api/dueno/correos/enviar';
const CUERPO = {
  destinatario: 'proveedor@ejemplo.test',
  asunto: 'Pedido de tomates',
  cuerpo: 'Hola:\n\nNecesitamos 10 kilos de tomates.\n\nUn saludo,\nEl Somarda',
  confirmar: true,
};

const conEntorno = async (cambios, fn) => {
  const previos = Object.fromEntries(Object.keys(cambios).map((k) => [k, process.env[k]]));
  Object.assign(process.env, cambios);
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(previos)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
};

let cookie;
let fetchFalso;
const enviar = (cuerpo, c = cookie, ip = otraIp()) =>
  supertest(app).post(RUTA).set('Cookie', c).set('X-Forwarded-For', ip).send(cuerpo);

beforeEach(async () => {
  sembrar();
  cookie = await entrarDemo();
  fetchFalso = vi.fn();
  vi.stubGlobal('fetch', fetchFalso);
  process.env.CORREO_PROVEEDOR = '';
  process.env.CORREO_API_KEY = 're_prueba';
  process.env.LIMITE_CORREOS_POR_MINUTO = '100000';
  process.env.LIMITE_CORREOS_POR_DIA = '100000';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('POST /api/dueno/correos/enviar', () => {
  it('sin sesión da 401 y no envía', async () => {
    const res = await supertest(app).post(RUTA).set('X-Forwarded-For', otraIp()).send(CUERPO);
    expect(res.status).toBe(401);
    expect(res.body.codigo).toBe('sesion_no_valida');
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('sin proveedor configurado la ruta no existe y la Cuenta no anuncia envío', async () => {
    await conEntorno({ CORREO_API_KEY: '' }, async () => {
      const cuenta = await supertest(app).get('/api/cuenta').set('Cookie', cookie).set('X-Forwarded-For', otraIp());
      expect(cuenta.body.correo_envio).toBe(false);
      const res = await enviar(CUERPO);
      expect(res.status).toBe(404);
      expect(res.body.codigo).toBe('ruta_no_encontrada');
      expect(fetchFalso).not.toHaveBeenCalled();
    });
  });

  it('con proveedor configurado la Cuenta anuncia correo_envio y pide confirmación', async () => {
    expect((await supertest(app).get('/api/cuenta').set('Cookie', cookie).set('X-Forwarded-For', otraIp())).body.correo_envio).toBe(true);
    const sinConfirmar = await enviar({ ...CUERPO, confirmar: false });
    expect(sinConfirmar.status).toBe(400);
    expect(sinConfirmar.body.codigo).toBe('datos_no_validos');
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('valida destinatario, asunto y mensaje', async () => {
    for (const cuerpo of [
      { ...CUERPO, destinatario: '' },
      { ...CUERPO, destinatario: 'sin-arroba' },
      { ...CUERPO, destinatario: 'a@b' },
      { ...CUERPO, asunto: '  ' },
      { ...CUERPO, asunto: 'x'.repeat(121) },
      { ...CUERPO, cuerpo: '' },
      { ...CUERPO, cuerpo: 'x'.repeat(3001) },
    ]) {
      const res = await enviar(cuerpo);
      expect(res.status).toBe(400);
      expect(res.body.codigo).toBe('datos_no_validos');
    }
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('con clave re_... envía por Resend desde el email del dueño que ha iniciado sesión', async () => {
    fetchFalso.mockResolvedValue({ ok: true, json: async () => ({ id: 're_123' }) });
    const res = await enviar(CUERPO);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, id: 're_123' });
    const [url, opciones] = fetchFalso.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers).toEqual({ Authorization: 'Bearer re_prueba', 'Content-Type': 'application/json' });
    expect(JSON.parse(opciones.body)).toEqual({
      from: 'La Comanda <tecnara.grupo04@gmail.com>',
      to: ['proveedor@ejemplo.test'],
      subject: 'Pedido de tomates',
      text: CUERPO.cuerpo,
    });
  });

  it('con CORREO_PROVEEDOR=brevo envía por Brevo desde el email del dueño que ha iniciado sesión', async () => {
    await conEntorno({ CORREO_PROVEEDOR: 'brevo', CORREO_API_KEY: 'xkeysib-prueba' }, async () => {
      fetchFalso.mockResolvedValue({ ok: true, json: async () => ({ messageId: '<abc@ejemplo.test>' }) });
      const res = await enviar(CUERPO);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true, id: '<abc@ejemplo.test>' });
      const [url, opciones] = fetchFalso.mock.calls[0];
      expect(url).toBe('https://api.brevo.com/v3/smtp/email');
      expect(opciones.headers).toEqual({ 'api-key': 'xkeysib-prueba', 'Content-Type': 'application/json' });
      expect(JSON.parse(opciones.body)).toEqual({
        sender: { email: 'tecnara.grupo04@gmail.com', name: 'La Comanda' },
        to: [{ email: 'proveedor@ejemplo.test' }],
        subject: 'Pedido de tomates',
        textContent: CUERPO.cuerpo,
      });
    });
  });

  it('otro dueño envía desde su propio email de login, no desde uno fijo', async () => {
    await conEntorno({ CORREO_PROVEEDOR: 'brevo', CORREO_API_KEY: 'xkeysib-prueba' }, async () => {
      const email = `otro${otraIp()}@ejemplo.test`;
      const registro = await supertest(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
        .send({ email, password: 'contrasena-segura', restaurante: 'Casa Otra', mesas: 4 });
      fetchFalso.mockResolvedValue({ ok: true, json: async () => ({ messageId: '<otro@ejemplo.test>' }) });
      expect((await enviar(CUERPO, cookieDe(registro))).status).toBe(200);
      expect(JSON.parse(fetchFalso.mock.calls[0][1].body).sender).toEqual({ email, name: 'Casa Otra' });
    });
  });

  it('si el proveedor falla o no responde da 502 genérico', async () => {
    fetchFalso.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ message: 'detalle del proveedor' }) });
    const uno = await enviar(CUERPO);
    expect(uno.status).toBe(502);
    expect(uno.body.codigo).toBe('correo_no_enviado');
    expect(uno.body.error).not.toContain('detalle del proveedor');

    fetchFalso.mockRejectedValueOnce(new TypeError('network down'));
    const dos = await enviar(CUERPO);
    expect(dos.status).toBe(502);
    expect(dos.body.codigo).toBe('correo_no_enviado');
  });

  it('limita los envíos por minuto e IP', async () => {
    await conEntorno({ LIMITE_CORREOS_POR_MINUTO: '1' }, async () => {
      fetchFalso.mockResolvedValue({ ok: true, json: async () => ({ id: 're_ok' }) });
      const ip = otraIp();
      expect((await enviar(CUERPO, cookie, ip)).status).toBe(200);
      const segundo = await enviar(CUERPO, cookie, ip);
      expect(segundo.status).toBe(429);
      expect(segundo.body.codigo).toBe('demasiados_envios');
      expect(fetchFalso).toHaveBeenCalledTimes(1);
    });
  });

  it('limita los envíos por día y restaurante', async () => {
    await conEntorno({ LIMITE_CORREOS_POR_DIA: '1' }, async () => {
      fetchFalso.mockResolvedValue({ ok: true, json: async () => ({ id: 're_ok' }) });
      const registro = await supertest(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
        .send({ email: `correo${otraIp()}@ejemplo.test`, password: 'contrasena-segura', restaurante: 'Casa Correo', mesas: 4 });
      const otraCookie = cookieDe(registro);
      expect((await enviar(CUERPO, otraCookie)).status).toBe(200);
      const segundo = await enviar(CUERPO, otraCookie);
      expect(segundo.status).toBe(429);
      expect(segundo.body.codigo).toBe('demasiados_envios');
      expect(fetchFalso).toHaveBeenCalledTimes(1);
    });
  });
});
