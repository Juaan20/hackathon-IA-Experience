// Etapa 7 (plan 14): fotos de los platos (F37) e ingredientes sugeridos con IA o recetario (F38).
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ia.js', () => ({ pedirJson: vi.fn(), iaConfigurada: vi.fn(() => false) }));

const { app, sembrar, entrarDemo, otraIp, cookieDe } = await import('./ayuda.js');
const { pedirJson, iaConfigurada } = await import('../src/ia.js');

// PNG de 1×1 píxel.
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

let cookie;
const dueno = (metodo, ruta) => request(app)[metodo](ruta).set('Cookie', cookie);
const sugerir = (cuerpo) => dueno('post', '/api/dueno/platos/sugerir').send(cuerpo);
const ingrediente = (respuesta, nombre) => respuesta.body.ingredientes.find((i) => i.nombre === nombre);

beforeEach(async () => {
  sembrar();
  vi.mocked(pedirJson).mockReset();
  vi.mocked(iaConfigurada).mockReturnValue(false);
  cookie = await entrarDemo();
});

describe('F38: ingredientes sugeridos', () => {
  it('sin IA, el recetario propone por el nombre y la ficha la revisa el dueño', async () => {
    const res = await sugerir({ nombre: 'Croquetas caseras de jamón' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ modo: 'recetario', plato_detectado: 'Croquetas' });
    expect(ingrediente(res, 'bechamel (harina, leche y mantequilla)').alergenos).toEqual(['gluten', 'leche']);
    expect(ingrediente(res, 'huevo').alergenos).toEqual(['huevos']);
    expect(res.body.descripcion).not.toBe('');
    expect(pedirJson).not.toHaveBeenCalled();
  });

  it('elige la receta más concreta: «arroz negro» antes que otra con «arroz»', async () => {
    expect((await sugerir({ nombre: 'Arroz negro con alioli' })).body.plato_detectado).toBe('Arroz negro');
    expect((await sugerir({ nombre: 'Tarta de queso al horno' })).body.plato_detectado).toBe('Tarta de queso');
  });

  it('un plato que no conoce da modo «ninguno» y sin ingredientes', async () => {
    expect((await sugerir({ nombre: 'Especial del chef Xyzzy' })).body).toEqual({
      modo: 'ninguno', plato_detectado: null, descripcion: '', ingredientes: [], trazas: [],
    });
  });

  it('valida: hace falta nombre o foto, y la foto tiene que ser una imagen', async () => {
    expect((await sugerir({})).body.codigo).toBe('datos_no_validos');
    expect((await sugerir({ nombre: 'x'.repeat(61) })).body.codigo).toBe('datos_no_validos');
    expect((await sugerir({ imagen: 'data:text/plain;base64,aG9sYQ==' })).body.codigo).toBe('foto_no_valida');
  });

  it('con IA usa la foto, filtra códigos que no existen y el diccionario añade alérgenos olvidados', async () => {
    vi.mocked(iaConfigurada).mockReturnValue(true);
    vi.mocked(pedirJson).mockResolvedValue({
      plato: 'Gambas al pil pil', descripcion: 'Gambas en aceite con ajo.',
      ingredientes: [{ nombre: 'gambas', alergenos: [] }, { nombre: 'ajo', alergenos: ['inventado'] }, { nombre: 'ajo', alergenos: [] }],
      trazas: ['moluscos', 'nada'],
    });
    const res = await sugerir({ nombre: 'Gambas pil pil', imagen: PNG });
    expect(res.body).toMatchObject({ modo: 'ia', plato_detectado: 'Gambas al pil pil', trazas: ['moluscos'] });
    expect(res.body.ingredientes).toEqual([{ nombre: 'gambas', alergenos: ['crustaceos'] }, { nombre: 'ajo', alergenos: [] }]);
    expect(vi.mocked(pedirJson).mock.calls[0][0].imagen).toBe(PNG);
  });

  it('alérgenos ocultos que la IA olvida los añade el diccionario: salsa de soja → gluten; kimchi → pescado y crustáceos', async () => {
    vi.mocked(iaConfigurada).mockReturnValue(true);
    vi.mocked(pedirJson).mockResolvedValue({
      plato: 'Bao de panceta', descripcion: '',
      ingredientes: [{ nombre: 'Salsa de soja', alergenos: ['soja'] }, { nombre: 'Kimchi', alergenos: [] }],
      trazas: [],
    });
    const res = await sugerir({ nombre: 'Bao de panceta con kimchi' });
    expect(ingrediente(res, 'Salsa de soja').alergenos).toEqual(['gluten', 'soja']);
    expect(ingrediente(res, 'Kimchi').alergenos).toEqual(['crustaceos', 'pescado']);
  });

  it('si la IA reconoce el plato pero no da ingredientes, los pone el recetario', async () => {
    vi.mocked(iaConfigurada).mockReturnValue(true);
    vi.mocked(pedirJson).mockResolvedValue({ plato: 'Pulpo a la gallega', descripcion: '', ingredientes: [], trazas: [] });
    const res = await sugerir({ imagen: PNG });
    expect(res.body).toMatchObject({ modo: 'recetario', plato_detectado: 'Pulpo a la gallega' });
    expect(ingrediente(res, 'pulpo').alergenos).toEqual(['moluscos']);
  });

  it('si la IA falla, contesta el recetario', async () => {
    vi.mocked(iaConfigurada).mockReturnValue(true);
    vi.mocked(pedirJson).mockResolvedValue(null);
    expect((await sugerir({ nombre: 'Patatas bravas' })).body.modo).toBe('recetario');
  });

  it('sin sesión del dueño da 401', async () => {
    expect((await request(app).post('/api/dueno/platos/sugerir').send({ nombre: 'Croquetas' })).status).toBe(401);
  });
});

describe('F37: foto del plato', () => {
  it('subir, verla en la carta pública, servirla y quitarla', async () => {
    const subida = await dueno('put', '/api/dueno/platos/1/foto').send({ imagen: PNG });
    expect(subida.status).toBe(200);
    expect(subida.body.imagen).toMatch(/^\/api\/r\/lacomanda\/platos\/1\/foto\?v=\d+$/);

    const carta = await request(app).get('/api/carta');
    expect(carta.body.platos.find((p) => p.id === 1).imagen).toBe(subida.body.imagen);

    const foto = await request(app).get(subida.body.imagen).buffer(true);
    expect(foto.status).toBe(200);
    expect(foto.type).toBe('image/png');
    expect(foto.headers['cache-control']).toContain('immutable');
    expect(foto.body.length).toBeGreaterThan(0);

    const quitada = await dueno('delete', '/api/dueno/platos/1/foto');
    expect(quitada.body.imagen).toBe('/platos/1.svg');
    expect((await request(app).get('/api/r/lacomanda/platos/1/foto')).body.codigo).toBe('foto_no_existe');
  });

  it('rechaza lo que no es una imagen o pesa más de 1 MB', async () => {
    expect((await dueno('put', '/api/dueno/platos/1/foto').send({ imagen: 'hola' })).body.codigo).toBe('foto_no_valida');
    const grande = `data:image/jpeg;base64,${Buffer.alloc(1024 * 1024 + 10, 1).toString('base64')}`;
    expect((await dueno('put', '/api/dueno/platos/1/foto').send({ imagen: grande })).body.codigo).toBe('foto_no_valida');
  });

  it('un dueño no puede poner foto a un plato de otro restaurante', async () => {
    const registro = await request(app).post('/api/cuenta/registro').set('X-Forwarded-For', otraIp())
      .send({ email: 'otro@ejemplo.test', password: 'contrasena-segura', restaurante: 'Otro', mesas: 4 });
    cookie = cookieDe(registro);
    expect((await dueno('put', '/api/dueno/platos/1/foto').send({ imagen: PNG })).body.codigo).toBe('plato_no_existe');
  });
});
