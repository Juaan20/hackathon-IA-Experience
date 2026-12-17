// Guardar, leer, transiciones (7.2) y forma del objeto Pedido (7.3).
import { randomUUID } from 'node:crypto';
import { CODIGOS, NOMBRE } from './alergenos.js';
import { ErrorApi, cuerpoObjeto, datosNoValidos } from './app.js';
import { db, DEMO, enTransaccion, leerPlatos } from './db.js';
import { activosDe, decidir, necesitaRevisar } from './decidir.js';
import { analizarNota } from './notas.js';
import { completarConIA } from './notasIA.js';
import { menuPublico } from './menuDia.js';
import { exigirMesaAbiertaDesde } from './sesionesMesa.js';

export const fechaMadrid = (fecha) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(fecha);

const filaDe = (codigo) => db.prepare('SELECT * FROM pedidos WHERE codigo = ?').get(codigo);
const lineasDe = (numero) => db.prepare('SELECT * FROM lineas WHERE pedido_numero = ? ORDER BY id').all(numero);
const noExiste = () => new ErrorApi(404, 'pedido_no_existe', 'No encontramos ese pedido.');

// F32: destino de un plato por su categoría. El plato oculto del menú no va ni a cocina ni a barra.
const DESTINO_SQL = "CASE WHEN p.oculto = 1 THEN 'ninguno' ELSE c.destino END";
const platosConDestino = (rid) => new Map(
  db.prepare(`SELECT p.id, p.nombre, ${DESTINO_SQL} AS destino FROM platos p JOIN categorias c ON c.id = p.categoria_id WHERE p.restaurante_id = ?`)
    .all(rid).map((p) => [p.id, p]),
);
// Condición SQL: el pedido (tabla pedidos) tiene alguna línea con ese destino.
const tieneLineas = (destino) => `EXISTS (
  SELECT 1 FROM lineas l JOIN platos p ON p.id = l.plato_id JOIN categorias c ON c.id = p.categoria_id
  WHERE l.pedido_numero = pedidos.numero AND ${DESTINO_SQL} = '${destino}')`;
const cuentaLineas = (numero, destino) => db.prepare(
  `SELECT COUNT(*) AS n FROM lineas l JOIN platos p ON p.id = l.plato_id JOIN categorias c ON c.id = p.categoria_id
   WHERE l.pedido_numero = ? AND ${DESTINO_SQL} = ?`,
).get(numero, destino).n;

// `solo`: 'cocina' o 'barra' deja solo esas líneas (las alergias activas se calculan con todas).
function forma(fila, solo = null) {
  const platos = platosConDestino(fila.restaurante_id);
  const marcados = JSON.parse(fila.alergenos_marcados);
  const lineas = lineasDe(fila.numero).map((l) => {
    const analisis = JSON.parse(l.analisis);
    return {
      id: l.id,
      plato_id: l.plato_id,
      nombre: platos.get(l.plato_id)?.nombre,
      cantidad: l.cantidad,
      precio_centimos: l.precio_centimos,
      nota: l.nota,
      modificaciones: analisis.modificaciones,
      detecciones: analisis.detecciones,
      sin_entender: analisis.sin_entender,
      revisar: necesitaRevisar(analisis),
      avisos: analisis.avisos,
      menu_dia: l.menu_dia === 1,
      destino: platos.get(l.plato_id)?.destino ?? 'cocina',
    };
  });
  const pedido = {
    codigo: fila.codigo,
    numero: fila.numero,
    mesa: fila.mesa,
    estado: fila.estado,
    estado_barra: fila.estado_barra,
    creado_en: fila.creado_en,
    enviado_en: fila.enviado_en,
    // Etapa 8: cada estación confirma su aviso. Cocina y barra ven el suyo; el móvil, el primero que haya.
    aviso_visto_en: solo === 'barra' ? fila.aviso_visto_barra_en
      : solo === 'cocina' ? fila.aviso_visto_en
        : (fila.aviso_visto_en ?? fila.aviso_visto_barra_en),
    requiere_aviso: fila.requiere_aviso === 1,
    modo: fila.modo,
    total_centimos: lineas.reduce((suma, l) => suma + l.precio_centimos * l.cantidad, 0),
    alergenos_marcados: marcados,
    alergenos_activos: activosDe(marcados, lineas),
    lineas,
  };
  if (solo === 'cocina') {
    return { ...pedido, lineas: lineas.filter((l) => l.destino === 'cocina'), otras_lineas: lineas.filter((l) => l.destino === 'barra').length };
  }
  if (solo === 'barra') return { ...pedido, lineas: lineas.filter((l) => l.destino === 'barra') };
  return pedido;
}

export function leerPedido(codigo) {
  const fila = filaDe(codigo);
  if (!fila) throw noExiste();
  return forma(fila);
}

const MAX_LINEAS = 20;

const platoDeMenu = (valor, obligatorio) => {
  if (valor === undefined || valor === null) {
    if (obligatorio) throw datosNoValidos('Cada menú necesita un primero y un segundo.');
    return null;
  }
  const { plato_id, nota = '' } = cuerpoObjeto(valor);
  if (!Number.isInteger(plato_id)) throw datosNoValidos('El plato del menú no es válido.');
  if (typeof nota !== 'string' || nota.length > 200) throw datosNoValidos('La nota admite 200 caracteres.');
  return { plato_id, nota: nota.normalize('NFC') };
};

// F33: [{primero, segundo, postre | null}], de 0 a 5.
function validarMenus(menus) {
  if (!Array.isArray(menus) || menus.length > 5) throw datosNoValidos('El pedido admite de 0 a 5 menús del día.');
  return menus.map((m) => {
    const { primero, segundo, postre } = cuerpoObjeto(m);
    return { primero: platoDeMenu(primero, true), segundo: platoDeMenu(segundo, true), postre: platoDeMenu(postre, false) };
  });
}

function validarPedido(cuerpo, mesas) {
  const { mesa, alergenos_marcados = [], sin_ia = false, lineas = [], menus: menusCrudos = [] } = cuerpoObjeto(cuerpo);
  if (!Number.isInteger(mesa)) throw datosNoValidos('La mesa no es válida.');
  if (!Array.isArray(alergenos_marcados) || !alergenos_marcados.every((a) => CODIGOS.includes(a))) {
    throw datosNoValidos('La lista de alergias no es válida.');
  }
  if (typeof sin_ia !== 'boolean') throw datosNoValidos('sin_ia debe ser verdadero o falso.');
  const menus = validarMenus(menusCrudos);
  if (!Array.isArray(lineas) || lineas.length + menus.length < 1 || lineas.length > MAX_LINEAS) {
    throw datosNoValidos('El pedido debe tener de 1 a 20 líneas.');
  }
  const guardadas = lineas.length + menus.reduce((suma, m) => suma + (m.postre ? 4 : 3), 0);
  if (guardadas > MAX_LINEAS) throw datosNoValidos('El pedido admite hasta 20 líneas contando los platos de cada menú.');
  const limpias = lineas.map((linea) => {
    const { plato_id, cantidad, nota = '' } = cuerpoObjeto(linea);
    if (!Number.isInteger(plato_id)) throw datosNoValidos('El plato no es válido.');
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) throw datosNoValidos('La cantidad va de 1 a 20.');
    if (typeof nota !== 'string' || nota.length > 200) throw datosNoValidos('La nota admite 200 caracteres.');
    return { plato_id, cantidad, nota: nota.normalize('NFC') };
  });
  if (mesa < 1 || mesa > mesas) throw new ErrorApi(404, 'mesa_no_existe', 'Esta mesa no existe. Pide ayuda al personal.');
  return { mesa, marcados: CODIGOS.filter((c) => alergenos_marcados.includes(c)), sin_ia, lineas: limpias, menus };
}

// Líneas a guardar: las sueltas y, por cada menú, la del plato oculto (precio del menú) y sus platos a 0 €.
function lineasAGuardar(restaurante, lineas, menus) {
  const platos = new Map(leerPlatos(restaurante.id).map((p) => [p.id, p]));
  if (!lineas.every((l) => platos.has(l.plato_id))) {
    throw new ErrorApi(404, 'plato_no_existe', 'Ese plato no está en la carta.');
  }
  const filas = lineas.map((l) => {
    const plato = platos.get(l.plato_id);
    return { ...l, plato, precio: plato.precio_centimos, coste: plato.coste_centimos, menu_dia: 0 };
  });
  if (menus.length) {
    const menu = menuPublico(restaurante.id);
    if (!menu) throw new ErrorApi(409, 'menu_no_disponible', 'Hoy no hay menú del día.');
    const oculto = leerPlatos(restaurante.id, { ocultos: true }).find((p) => p.oculto);
    for (const m of menus) {
      const platosMenu = [];
      for (const [campo, lista] of [['primero', menu.primeros], ['segundo', menu.segundos], ['postre', menu.postres]]) {
        const elegido = m[campo];
        if (!elegido) continue;
        if (!lista.includes(elegido.plato_id)) throw datosNoValidos(`Ese ${campo} no está en el menú del día.`);
        const plato = platos.get(elegido.plato_id);
        // Coste 0: el coste de los platos va en la línea del menú, para que la rentabilidad no dé márgenes negativos.
        platosMenu.push({ ...elegido, cantidad: 1, plato, precio: 0, coste: 0, menu_dia: 1 });
      }
      // Sin coste en algún plato no hay margen del menú (decisión 15): la línea queda sin coste.
      const costes = platosMenu.map((f) => f.plato.coste_centimos);
      const coste = costes.includes(null) ? null : costes.reduce((a, b) => a + b, 0);
      filas.push({ plato_id: oculto.id, cantidad: 1, nota: '', plato: oculto, precio: menu.precio_centimos, coste, menu_dia: 1 }, ...platosMenu);
    }
  }
  const agotado = filas.find((f) => f.plato.agotado);
  if (agotado) throw new ErrorApi(409, 'plato_agotado', `${agotado.plato.nombre} está agotado. Quítalo del pedido.`);
  return filas;
}

const paraGuardar = ({ modificaciones, detecciones, sin_entender }, avisos) =>
  JSON.stringify({ modificaciones, detecciones, sin_entender, avisos });

// `restaurante`: el de la ruta (por defecto, la demo con sus 15 mesas). Solo admite platos de ese restaurante.
export async function crearPedido(cuerpo, ahora = new Date(), { usarIA = true, restaurante = { id: DEMO, mesas: 15 } } = {}) {
  const { mesa, marcados, sin_ia, lineas: sueltas, menus } = validarPedido(cuerpo, restaurante.mesas);
  const lineas = lineasAGuardar(restaurante, sueltas, menus);
  const base = lineas.map((l) => analizarNota(l.nota));
  const { analisis, modo } = await completarConIA({ lineas, analisis: base, sinIa: sin_ia || !usarIA });

  const decision = decidir(marcados, analisis.map((a, i) => ({ ...a, plato: lineas[i].plato })));
  const codigo = randomUUID();

  enTransaccion(() => {
    const haceUnaHora = new Date(ahora.getTime() - 3_600_000).toISOString();
    db.prepare("DELETE FROM pedidos WHERE estado = 'borrador' AND creado_en < ?").run(haceUnaHora);
    const { lastInsertRowid } = db
      .prepare(
        "INSERT INTO pedidos (restaurante_id, codigo, mesa, estado, alergenos_marcados, requiere_aviso, modo, creado_en) VALUES (?, ?, ?, 'borrador', ?, ?, ?, ?)",
      )
      .run(restaurante.id, codigo, mesa, JSON.stringify(marcados), Number(decision.requiere_aviso), modo, ahora.toISOString());
    const insertar = db.prepare(
      `INSERT INTO lineas (pedido_numero, plato_id, cantidad, precio_centimos, coste_centimos, nota, analisis, menu_dia)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    lineas.forEach((l, i) => {
      insertar.run(lastInsertRowid, l.plato_id, l.cantidad, l.precio, l.coste, l.nota, paraGuardar(analisis[i], decision.avisos[i]), l.menu_dia);
    });
  });
  return leerPedido(codigo);
}

export function corregirPedido(codigo, cuerpo) {
  const fila = filaDe(codigo);
  if (!fila) throw noExiste();
  if (fila.estado !== 'borrador') throw new ErrorApi(409, 'pedido_ya_enviado', 'Este pedido ya se ha enviado.');

  const { correcciones } = cuerpoObjeto(cuerpo);
  if (!Array.isArray(correcciones)) throw datosNoValidos('Falta la lista de correcciones.');

  const lineas = lineasDe(fila.numero).map((l) => ({ ...l, datos: JSON.parse(l.analisis) }));
  const existe = (c) => lineas.some((l) => l.id === c?.linea_id && l.datos.detecciones.some((d) => d.alergeno === c.alergeno));
  if (!correcciones.every(existe)) {
    throw new ErrorApi(400, 'correccion_no_valida', 'Esa corrección no corresponde a este pedido.');
  }
  const marcados = JSON.parse(fila.alergenos_marcados);
  const marcada = correcciones.find((c) => marcados.includes(c.alergeno));
  if (marcada) {
    const nombre = NOMBRE[marcada.alergeno];
    throw new ErrorApi(
      409, 'alergeno_marcado',
      `Has marcado ${nombre} en tu lista de alergias. Si no es una alergia, desmárcala allí.`,
    );
  }

  const platos = new Map(leerPlatos(fila.restaurante_id, { ocultos: true }).map((p) => [p.id, p]));
  for (const l of lineas) {
    for (const d of l.datos.detecciones) {
      d.corregida = correcciones.some((c) => c.linea_id === l.id && c.alergeno === d.alergeno);
    }
  }
  const decision = decidir(
    marcados,
    lineas.map((l) => ({ ...l.datos, tiene_alergia: analizarNota(l.nota).tiene_alergia, plato: platos.get(l.plato_id) })),
  );

  enTransaccion(() => {
    const actualizar = db.prepare('UPDATE lineas SET analisis = ? WHERE id = ?');
    lineas.forEach((l, i) => actualizar.run(paraGuardar(l.datos, decision.avisos[i]), l.id));
    db.prepare('UPDATE pedidos SET requiere_aviso = ? WHERE numero = ?').run(Number(decision.requiere_aviso), fila.numero);
  });
  return leerPedido(codigo);
}

const BORRADOR_CADUCA_MS = 30 * 60_000;

export function confirmarPedido(codigo, cuerpo, ahora = new Date()) {
  const fila = filaDe(codigo);
  if (!fila) throw noExiste();
  if (fila.estado !== 'borrador') return forma(fila);

  const { acepta_avisos } = cuerpoObjeto(cuerpo);
  if (typeof acepta_avisos !== 'boolean') throw datosNoValidos('Falta acepta_avisos.');
  // Etapa 8: los avisos se calcularon al crear el borrador. Si es de hace más de 30 min, la ficha de algún
  // plato pudo cambiar (alérgenos, agotado): hay que revisarlo otra vez para que el aviso sea el de ahora.
  if (ahora.getTime() - new Date(fila.creado_en).getTime() > BORRADOR_CADUCA_MS) {
    throw new ErrorApi(409, 'borrador_caducado', 'Tu pedido lleva un rato sin enviarse. Revísalo otra vez antes de mandarlo.');
  }
  // Etapa 10: si la mesa se cobró o se cerró después de crear el borrador, ya no se envía.
  exigirMesaAbiertaDesde(fila.restaurante_id, fila.mesa, fila.creado_en, ahora);
  if (fila.requiere_aviso && !acepta_avisos) {
    throw new ErrorApi(409, 'aviso_sin_aceptar', 'Tu pedido tiene avisos de alergia. Revísalos antes de enviarlo.');
  }
  // F32: la barra recibe la ronda si tiene alguna línea de barra.
  const barra = cuentaLineas(fila.numero, 'barra') > 0 ? 'recibido' : null;
  db.prepare("UPDATE pedidos SET estado = 'recibido', enviado_en = ?, fecha = ?, estado_barra = ? WHERE numero = ?")
    .run(ahora.toISOString(), fechaMadrid(ahora), barra, fila.numero);
  return leerPedido(codigo);
}

const ORDEN_COMANDAS = 'ORDER BY requiere_aviso DESC, (aviso_visto_en IS NOT NULL) ASC, enviado_en ASC, numero ASC';

/** Cocina: rondas con alguna línea de cocina, solo con esas líneas. */
export function pedidosDeCocina(restauranteId = DEMO) {
  return db
    .prepare(
      `SELECT * FROM pedidos WHERE restaurante_id = ? AND estado IN ('recibido', 'preparando', 'listo') AND ${tieneLineas('cocina')}
       ${ORDEN_COMANDAS}`,
    )
    .all(restauranteId)
    .map((fila) => forma(fila, 'cocina'));
}

/** F32 · Barra: rondas con bebidas por preparar o por servir, solo con las líneas de barra. */
export function pedidosDeBarra(restauranteId = DEMO) {
  return db
    .prepare(
      `SELECT * FROM pedidos WHERE restaurante_id = ? AND estado_barra IN ('recibido', 'listo') AND estado NOT IN ('anulado', 'borrador')
       AND ${tieneLineas('barra')} ${ORDEN_COMANDAS}`,
    )
    .all(restauranteId)
    .map((fila) => forma(fila, 'barra'));
}

// Para cocina (o barra), un borrador, un pedido de otro restaurante o uno sin líneas suyas no existen.
function filaEnCocina(codigo, restauranteId, destino = 'cocina') {
  const fila = filaDe(codigo);
  if (!fila || fila.estado === 'borrador' || fila.restaurante_id !== restauranteId) throw noExiste();
  if (cuentaLineas(fila.numero, destino) === 0) throw noExiste();
  return fila;
}

export function marcarAvisoVisto(codigo, restauranteId = DEMO, ahora = new Date(), destino = 'cocina') {
  const fila = filaEnCocina(codigo, restauranteId, destino);
  if (!fila.requiere_aviso) throw new ErrorApi(409, 'sin_aviso', 'Esta comanda no tiene aviso.');
  // Etapa 8: el aviso visto en barra no vale para cocina ni al revés (cada una confirma lo que prepara).
  const columna = destino === 'barra' ? 'aviso_visto_barra_en' : 'aviso_visto_en';
  if (!fila[columna]) {
    db.prepare(`UPDATE pedidos SET ${columna} = ? WHERE numero = ?`).run(ahora.toISOString(), fila.numero);
  }
  return forma(filaDe(codigo), destino);
}

const DESTINOS = {
  recibido: ['preparando', 'anulado'],
  preparando: ['listo', 'anulado'],
  listo: ['servido'],
  servido: [],
  anulado: [],
};

export function cambiarEstado(codigo, cuerpo, restauranteId = DEMO) {
  const { estado } = cuerpoObjeto(cuerpo);
  if (typeof estado !== 'string' || !Object.hasOwn(DESTINOS, estado)) throw datosNoValidos('Ese estado no existe.');
  const fila = filaEnCocina(codigo, restauranteId);
  if (fila.estado === estado) return forma(fila, 'cocina');
  if (!DESTINOS[fila.estado].includes(estado)) {
    throw new ErrorApi(409, 'transicion_no_valida', 'Esta comanda ya no admite ese cambio.');
  }
  if (fila.estado === 'recibido' && fila.requiere_aviso && !fila.aviso_visto_en) {
    throw new ErrorApi(409, 'aviso_sin_ver', 'Marca el aviso de alergia como visto antes de continuar.');
  }
  // «Pedir otro plato» (anulado) anula la ronda entera, también lo de barra.
  db.prepare('UPDATE pedidos SET estado = ? WHERE numero = ?').run(estado, fila.numero);
  return forma(filaDe(codigo), 'cocina');
}

const SIGUIENTE_BARRA = { recibido: 'listo', listo: 'servido' };

/** F32: recibido → listo → servido. Si la ronda no tiene cocina, el estado del pedido sigue a la barra. */
export function cambiarEstadoBarra(codigo, cuerpo, restauranteId = DEMO) {
  const { estado } = cuerpoObjeto(cuerpo);
  if (estado !== 'listo' && estado !== 'servido') throw datosNoValidos('En barra el estado es «listo» o «servido».');
  const fila = filaEnCocina(codigo, restauranteId, 'barra');
  if (fila.estado_barra === estado) return forma(fila, 'barra');
  if (fila.estado === 'anulado' || SIGUIENTE_BARRA[fila.estado_barra] !== estado) {
    throw new ErrorApi(409, 'transicion_no_valida', 'Esta comanda ya no admite ese cambio.');
  }
  if (fila.estado_barra === 'recibido' && fila.requiere_aviso && !fila.aviso_visto_barra_en) {
    throw new ErrorApi(409, 'aviso_sin_ver', 'Marca el aviso de alergia como visto antes de continuar.');
  }
  if (cuentaLineas(fila.numero, 'cocina') === 0) {
    db.prepare('UPDATE pedidos SET estado_barra = ?, estado = ? WHERE numero = ?').run(estado, estado, fila.numero);
  } else {
    db.prepare('UPDATE pedidos SET estado_barra = ? WHERE numero = ?').run(estado, fila.numero);
  }
  return forma(filaDe(codigo), 'barra');
}
