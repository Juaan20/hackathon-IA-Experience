// Datos de la demo (src/demo.js): carta de El Somarda y ~7 meses de histórico, sin tocar la cuenta ni los puestos.
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../src/db.js';
import { cargarDemo, cargarDemoSiVacia, DIAS_HISTORICO, NOMBRE_DEMO } from '../src/demo.js';
import { sembrar } from '../src/seed.js';

const AHORA = new Date('2026-12-16T13:30:00Z');
const uno = (sql, ...p) => db.prepare(sql).get(...p);

describe('demo', () => {
  let antes;
  beforeAll(() => {
    sembrar(AHORA);
    antes = {
      dueno: uno("SELECT * FROM duenos WHERE restaurante_id = 'lacomanda'"),
      puestos: db.prepare("SELECT * FROM puestos WHERE restaurante_id = 'lacomanda' ORDER BY id").all(),
      secreto: uno("SELECT secreto_mesas FROM restaurantes WHERE id = 'lacomanda'").secreto_mesas,
    };
    cargarDemo(AHORA);
  });

  it('carga la carta nueva con su nombre, mesas, zonas y menú del día', () => {
    const r = uno("SELECT * FROM restaurantes WHERE id = 'lacomanda'");
    expect(r.nombre).toBe(NOMBRE_DEMO);
    expect(r.mesas).toBe(20);
    expect(r.auto_abrir).toBe(1);
    expect(JSON.parse(r.zonas).map((z) => z.nombre)).toEqual(['Comedor', 'Terraza', 'Barra']);
    expect(JSON.parse(r.menu_dia).activo).toBe(true);
    const platos = uno("SELECT COUNT(*) AS n FROM platos WHERE restaurante_id = 'lacomanda' AND oculto = 0").n;
    expect(platos).toBeGreaterThanOrEqual(25);
    expect(platos).toBeLessThanOrEqual(35);
    expect(uno("SELECT COUNT(*) AS n FROM platos WHERE restaurante_id = 'lacomanda' AND agotado = 1").n).toBeGreaterThan(0);
    // Ninguno reutiliza las id 1-20 del seed (tienen dibujo propio).
    expect(uno("SELECT MIN(id) AS m FROM platos WHERE restaurante_id = 'lacomanda'").m).toBeGreaterThan(100);
  });

  it(`genera unos ${DIAS_HISTORICO} días de histórico hasta ayer y pedidos de hoy`, () => {
    const dias = uno("SELECT COUNT(DISTINCT fecha) AS n FROM pedidos WHERE restaurante_id = 'lacomanda' AND fecha < '2026-12-16'").n;
    expect(dias).toBeGreaterThanOrEqual(205);
    expect(dias).toBeLessThanOrEqual(DIAS_HISTORICO);
    expect(uno("SELECT MIN(fecha) AS f FROM pedidos WHERE restaurante_id = 'lacomanda'").f).toBe('2026-05-20');
    expect(uno("SELECT COUNT(*) AS n FROM pedidos WHERE restaurante_id = 'lacomanda' AND fecha = '2026-12-16'").n).toBeGreaterThan(5);
    // Hoy: una comanda con aviso de alergia, una llamada pendiente y mesas cobradas.
    expect(uno("SELECT COUNT(*) AS n FROM pedidos WHERE restaurante_id = 'lacomanda' AND fecha = '2026-12-16' AND requiere_aviso = 1").n).toBe(1);
    expect(uno("SELECT COUNT(*) AS n FROM llamadas WHERE restaurante_id = 'lacomanda' AND atendida_en IS NULL").n).toBe(1);
    expect(uno("SELECT COUNT(DISTINCT metodo) AS n FROM cobros WHERE restaurante_id = 'lacomanda' AND fecha = '2026-12-16'").n).toBe(2);
  });

  it('no toca la cuenta del dueño, los puestos ni el secreto de los QR', () => {
    expect(uno("SELECT * FROM duenos WHERE restaurante_id = 'lacomanda'")).toEqual(antes.dueno);
    expect(db.prepare("SELECT * FROM puestos WHERE restaurante_id = 'lacomanda' ORDER BY id").all()).toEqual(antes.puestos);
    expect(uno("SELECT secreto_mesas FROM restaurantes WHERE id = 'lacomanda'").secreto_mesas).toBe(antes.secreto);
  });

  it('con carta ya cargada no se vuelve a cargar al arrancar; recargar sale igual', () => {
    expect(cargarDemoSiVacia(AHORA)).toBe(false);
    const cuenta = () => uno("SELECT COUNT(*) AS n, SUM(total_centimos) AS t FROM cobros WHERE restaurante_id = 'lacomanda'");
    const primera = cuenta();
    cargarDemo(AHORA);
    expect(cuenta()).toEqual(primera); // semilla fija: mismas ventas
  });
});
