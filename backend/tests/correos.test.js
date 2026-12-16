// F23: borrador de correo del dueño. Con IA, sin IA y con respuesta de la IA no válida. Nunca se envía nada.
import supertest from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => true) }));

const { app, sembrar, entrarDemo, otraIp } = await import('./ayuda.js');
const { pedirJson, iaConfigurada } = await import('../src/ia.js');

const RUTA = '/api/dueno/correos/borrador';
const pedir = (cookie, cuerpo) => {
  const peticion = supertest(app).post(RUTA).set('X-Forwarded-For', otraIp());
  return (cookie ? peticion.set('Cookie', cookie) : peticion).send(cuerpo);
};

describe('POST /api/dueno/correos/borrador', () => {
  let cookie;
  beforeEach(async () => {
    sembrar();
    vi.mocked(pedirJson).mockReset();
    vi.mocked(iaConfigurada).mockReturnValue(true);
    cookie = await entrarDemo();
  });

  it('sin sesión responde 401 y no llama a la IA', async () => {
    const res = await pedir(null, { objetivo: 'Pedir 10 kilos de tomates' });
    expect(res.status).toBe(401);
    expect(res.body.codigo).toBe('sesion_no_valida');
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('con IA devuelve el asunto y el cuerpo que redacta, y le pasa el restaurante y el objetivo', async () => {
    vi.mocked(pedirJson).mockResolvedValue({ asunto: 'Pedido de tomates', cuerpo: 'Hola:\n\nNecesitamos 10 kilos.\n\nLa Comanda' });
    const res = await pedir(cookie, { objetivo: 'Pedir 10 kilos de tomates', destinatario: 'verduras@proveedor.test' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      destinatario: 'verduras@proveedor.test', asunto: 'Pedido de tomates', cuerpo: 'Hola:\n\nNecesitamos 10 kilos.\n\nLa Comanda', modo: 'ia',
    });
    const { usuario } = vi.mocked(pedirJson).mock.calls[0][0];
    expect(JSON.parse(usuario)).toEqual({ restaurante: 'La Comanda', destinatario: 'verduras@proveedor.test', objetivo: 'Pedir 10 kilos de tomates' });
  });

  it('si la IA falla devuelve la plantilla con el objetivo y la firma del restaurante', async () => {
    vi.mocked(pedirJson).mockResolvedValue(null);
    const res = await pedir(cookie, { objetivo: 'Cerramos el 24 por la tarde' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      destinatario: '', asunto: 'Mensaje de La Comanda', cuerpo: 'Hola:\n\nCerramos el 24 por la tarde\n\nUn saludo,\nLa Comanda', modo: 'plantilla',
    });
  });

  it('una respuesta de la IA vacía o demasiado larga no se usa', async () => {
    vi.mocked(pedirJson).mockResolvedValue({ asunto: 'x'.repeat(121), cuerpo: 'Hola' });
    expect((await pedir(cookie, { objetivo: 'Pedir pan' })).body.modo).toBe('plantilla');
    vi.mocked(pedirJson).mockResolvedValue({ asunto: '  ', cuerpo: 'Hola' });
    expect((await pedir(cookie, { objetivo: 'Pedir pan' })).body.modo).toBe('plantilla');
  });

  it('sin IA configurada no la llama', async () => {
    vi.mocked(iaConfigurada).mockReturnValue(false);
    const res = await pedir(cookie, { objetivo: 'Pedir pan' });
    expect(res.body.modo).toBe('plantilla');
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('valida el objetivo y el destinatario', async () => {
    for (const cuerpo of [{}, { objetivo: 'ab' }, { objetivo: 'x'.repeat(501) }, { objetivo: 'Pedir pan', destinatario: 'sin-arroba' }]) {
      const res = await pedir(cookie, cuerpo);
      expect(res.status).toBe(400);
      expect(res.body.codigo).toBe('datos_no_validos');
    }
    expect(pedirJson).not.toHaveBeenCalled();
  });
});
