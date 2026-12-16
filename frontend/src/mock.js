// MOCK: API de mentira para trabajar sin backend. Se apaga con USAR_MOCK en api.js.
// Los pedidos viven en localStorage para que /mesa/4 y /cocina compartan estado entre pestañas.
// El análisis de notas es una simulación pequeña: el de verdad está en backend/src/notas.js.

import { DIAS, euros, hoyEnMadrid, sumarDias, unidades as textoUnidades } from './formato.js'

const GUARDADO = 'comanda:mock'
const CLAVE = 'cocina-local'
const MESAS = 15

const ALERGENOS = Object.entries({
  gluten: 'gluten', crustaceos: 'crustáceos', huevos: 'huevos', pescado: 'pescado', cacahuetes: 'cacahuetes',
  soja: 'soja', leche: 'leche', frutos_cascara: 'frutos de cáscara', apio: 'apio', mostaza: 'mostaza',
  sesamo: 'sésamo', sulfitos: 'sulfitos', altramuces: 'altramuces', moluscos: 'moluscos',
}).map(([codigo, nombre]) => ({ codigo, nombre }))
const CODIGOS = ALERGENOS.map((a) => a.codigo)
const nombre = (codigo) => ALERGENOS.find((a) => a.codigo === codigo).nombre
const enOrden = (codigos) => CODIGOS.filter((c) => codigos.includes(c))

// id, nombre, categoría, precio, ingredientes [alérgenos], trazas, descripción, alias cortos
// Etapa 5: categorías con id, como las del seed (plan 7.3). `codigo` solo lo usa este mock.
const CATEGORIAS = ['entrantes', 'principales', 'postres', 'bebidas'].map((codigo, i) => ({
  id: i + 1, codigo, nombre: codigo[0].toUpperCase() + codigo.slice(1), orden: i + 1,
}))

const PLATOS = [
  [1, 'Croquetas de jamón', 'entrantes', 950, 'leche entera [leche], harina de trigo [gluten], huevo [huevos], pan rallado [gluten], jamón ibérico, cebolla', 'crustaceos moluscos pescado', 'Cremosas por dentro y crujientes por fuera.', 'croquetas'],
  [2, 'Ensaladilla rusa', 'entrantes', 800, 'patata, zanahoria, atún [pescado], mayonesa [huevos mostaza], guisantes', '', 'La de siempre, con atún y mayonesa.'],
  [3, 'Hummus con crudités', 'entrantes', 750, 'garbanzo, tahini [sesamo], apio [apio], zanahoria, limón', 'gluten', 'Crema de garbanzo con verduras crudas para mojar.', 'hummus'],
  [4, 'Calamares a la andaluza', 'entrantes', 1200, 'calamar [moluscos], harina de trigo [gluten], limón', 'crustaceos pescado', 'Rebozados en harina, con limón.'],
  [5, 'Gambas al ajillo', 'entrantes', 1450, 'gamba [crustaceos], ajo, guindilla, vino blanco [sulfitos]', '', 'En cazuela, con ajo y guindilla.'],
  [6, 'Ensalada de tomate y burrata', 'entrantes', 1100, 'tomate, burrata [leche], pesto de anacardos [frutos_cascara leche]', '', 'Tomate en rodajas, burrata y pesto de anacardos.'],
  [7, 'Arroz meloso de setas', 'principales', 1500, 'arroz, setas de temporada, fumet de gamba [crustaceos], cebolla, parmesano [leche], vino blanco [sulfitos]', '', 'Arroz cremoso con setas de temporada y parmesano.', 'arroz meloso|arroz de setas|arroz'],
  [8, 'Merluza a la plancha', 'principales', 1700, 'merluza [pescado], calabacín, zanahoria, limón', 'crustaceos moluscos', 'Con verduras salteadas y limón.', 'merluza'],
  [9, 'Entrecot con patatas', 'principales', 2100, 'entrecot de vaca, patata, pimiento de Padrón', 'gluten', 'Entrecot de vaca con patatas y pimientos de Padrón.', 'entrecot'],
  [10, 'Hamburguesa de la casa', 'principales', 1350, 'carne de ternera, pan brioche [gluten huevos leche], queso cheddar [leche], salsa de mostaza [mostaza], cebolla caramelizada', 'sesamo', 'Ternera, cheddar y cebolla caramelizada en pan brioche.', 'hamburguesa'],
  [11, 'Tallarines con verduras y soja', 'principales', 1250, 'tallarines de trigo [gluten huevos], salsa de soja [soja gluten], cacahuete tostado [cacahuetes], sésamo [sesamo], pimiento', '', 'Salteados con pimiento, soja y cacahuete tostado.', 'tallarines'],
  [12, 'Pollo asado con limón', 'principales', 1200, 'pollo, limón, patata, ajo, romero', '', 'Asado con patata, ajo y romero.', 'pollo asado|pollo'],
  [13, 'Tarta de queso', 'postres', 650, 'queso crema [leche], nata [leche], huevo [huevos], galleta [gluten]', 'frutos_cascara', 'Cremosa, con base de galleta.'],
  [14, 'Tarta del día', 'postres', 600, null, '', 'Pregunta al personal por la de hoy.'],
  [15, 'Brownie con nueces', 'postres', 650, 'chocolate [leche soja], nueces [frutos_cascara], huevo [huevos], mantequilla [leche], harina de trigo [gluten]', '', 'Bizcocho de chocolate con nueces.', 'brownie'],
  [16, 'Fruta de temporada', 'postres', 450, 'fruta de temporada', '', 'Cortada al momento.'],
  [17, 'Aperitivo de altramuces', 'entrantes', 350, 'altramuces [altramuces], sal', '', 'Para picar mientras llega lo demás.'],
  [18, 'Agua mineral', 'bebidas', 250, 'agua mineral', '', 'Botella de medio litro.'],
  [19, 'Caña de cerveza', 'bebidas', 300, 'malta de cebada [gluten], lúpulo', '', 'De barril, bien fría.'],
  [20, 'Copa de vino tinto', 'bebidas', 400, 'vino tinto [sulfitos]', '', 'Tinto de la casa.'],
].map(([id, nombrePlato, categoria, precio_centimos, texto, trazas, descripcion, alias = '']) => {
  const ingredientes = (texto?.split(', ') ?? []).map((trozo) => {
    const [, nombreIngrediente, codigos = ''] = trozo.match(/^(.*?)(?: \[(.*)\])?$/)
    return { nombre: nombreIngrediente, alergenos: codigos.split(' ').filter(Boolean) }
  })
  return {
    alias: [normalizar(nombrePlato), ...alias.split('|').filter(Boolean)],
    publico: {
      id, nombre: nombrePlato, categoria_id: CATEGORIAS.find((c) => c.codigo === categoria).id, imagen: `/platos/${id}.svg`, descripcion, precio_centimos,
      ficha_revisada: texto !== null,
      ingredientes,
      alergenos: enOrden(ingredientes.flatMap((i) => i.alergenos)),
      trazas: trazas.split(' ').filter(Boolean),
    },
  }
})
const platoPorId = (id) => PLATOS.find((p) => p.publico.id === id)?.publico

// --- Notas (simulación) ---

const DICCIONARIO = {
  gluten: 'gluten|trigo|pan|harina|celiac[oa]|celiaquia',
  crustaceos: 'crustaceo|gamba|langostino|cangrejo|marisco',
  huevos: 'huevo|mayonesa',
  pescado: 'pescado|atun|merluza',
  cacahuetes: 'cacahuete|frutos? secos?',
  soja: 'soja',
  leche: 'leche|lactosa|lacteo|queso|nata',
  frutos_cascara: 'nuez|nuec|almendra|avellana|anacardo|frutos? secos?|frutos de cascara',
  apio: 'apio',
  mostaza: 'mostaza',
  sesamo: 'sesamo|tahini|hummus',
  sulfitos: 'sulfito|vino',
  altramuces: 'altramuz|altramuc',
  moluscos: 'molusco|mejillon|calamar|pulpo|almeja|marisco',
}
const PALABRA_ALERGIA = /\b(?:alerg|intoleran|celiac|celiaq|anafil)\w*|\bno puedo (?:comer|tomar)\b|\bno toler[ao]\b|\bme sienta mal\b/g
const CAMBIO = /\b(sin|ni|extra de|extra) ([a-z ]+?)(?= (?:(?:alerg|intoleran|celiac|celiaq|anafil)\w*|ni|y|e|pero|porque|que|con|extra|es|soy|somos|tiene|tengo|por|para|mi|no|nunca|tampoco)\b| *[^a-z ]| *$)|\b(?:poco hecho|muy hecho|al punto)\b/g
const IGNORADAS = new Set(
  'a al la el los las un una de del y e es soy somos tiene tengo tenemos mi por favor gracias que con muy pero porque para me le nos hay tambien hijo hija marido mujer madre padre novio novia pareja nino nina amigo amiga hermano hermana abuelo abuela'.split(' '),
)

function normalizar(texto) {
  return texto.normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function detectar(texto) {
  return CODIGOS.flatMap((alergeno) => {
    const hallado = new RegExp(`\\b(?:${DICCIONARIO[alergeno]})(?:s|es)?\\b`).exec(texto)
    return hallado ? [{ alergeno, inicio: hallado.index, fin: hallado.index + hallado[0].length }] : []
  })
}

function analizar(nota) {
  const texto = normalizar(nota)
  const detecciones = detectar(texto).map((d) => ({
    alergeno: d.alergeno, origen: 'diccionario', texto: nota.slice(d.inicio, d.fin), inicio: d.inicio, fin: d.fin, corregida: false,
  }))
  const cambios = [...texto.matchAll(CAMBIO)]
  const modificaciones = cambios.map(([todo, verbo, que], i) => {
    if (!verbo) return todo
    const fin = cambios[i].index + todo.length
    return `${verbo.startsWith('extra') ? 'extra de' : 'sin'} ${nota.slice(fin - que.length, fin)}`
  })
  const resto = texto.split('')
  const tramos = [...detecciones.map((d) => [d.inicio, d.fin]), ...[...cambios, ...texto.matchAll(PALABRA_ALERGIA)].map((m) => [m.index, m.index + m[0].length])]
  for (const [inicio, fin] of tramos) resto.fill(' ', inicio, fin)
  const sueltas = resto.join('').split(/[^a-z0-9]+/).filter((p) => p && !IGNORADAS.has(p))
  return { modificaciones, detecciones, sin_entender: sueltas.join(' ') || null }
}

const mayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1)

function avisosDe(linea, activos) {
  const plato = platoPorId(linea.plato_id)
  const avisos = activos.flatMap((alergeno) => {
    const ingredientes = plato.ingredientes.filter((i) => i.alergenos.includes(alergeno)).map((i) => i.nombre)
    if (ingredientes.length) return [{ tipo: 'ingrediente', alergeno, ingredientes, mensaje: `La ficha indica ${nombre(alergeno)}: ${ingredientes.join(', ')}.` }]
    if (plato.trazas.includes(alergeno)) return [{ tipo: 'trazas', alergeno, ingredientes, mensaje: `La ficha indica posibles trazas de ${nombre(alergeno)}.` }]
    if (!plato.ficha_revisada) return [{ tipo: 'no_consta', alergeno, ingredientes, mensaje: `${mayuscula(nombre(alergeno))}: no consta, pregunta en cocina.` }]
    return []
  })
  const algoMas = linea.sin_entender?.split(' ').some((p) => !['no', 'nunca', 'tampoco'].includes(p))
  if (normalizar(linea.nota).search(PALABRA_ALERGIA) >= 0 && (!linea.detecciones.length || algoMas)) {
    avisos.push({ tipo: 'alergia_sin_identificar', alergeno: null, ingredientes: [], mensaje: 'No hemos identificado toda la alergia de la nota. Avisa al personal.' })
  }
  return avisos
}

function decidir(pedido) {
  const detectados = pedido.lineas.flatMap((l) => l.detecciones.filter((d) => !d.corregida).map((d) => d.alergeno))
  pedido.alergenos_activos = enOrden([...pedido.alergenos_marcados, ...detectados])
  for (const linea of pedido.lineas) {
    linea.avisos = avisosDe(linea, pedido.alergenos_activos)
    linea.revisar = linea.sin_entender !== null || linea.detecciones.some((d) => d.corregida)
  }
  pedido.requiere_aviso = pedido.lineas.some((l) => l.avisos.length > 0)
  return pedido
}

// --- Pedidos ---

const hoy = () => new Date().toLocaleDateString('sv-SE')
// crypto.randomUUID() no existe al abrir la web por http://<IP> en el móvil; getRandomValues sí.
const codigoNuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

function nuevoPedido(base, { mesa, alergenos_marcados, lineas }, extra) {
  const numero = base.siguiente++
  const pedido = decidir({
    codigo: codigoNuevo(), numero, mesa, estado: 'borrador',
    creado_en: new Date().toISOString(), enviado_en: null, aviso_visto_en: null,
    requiere_aviso: false, modo: 'diccionario',
    total_centimos: lineas.reduce((suma, l) => suma + l.cantidad * platoPorId(l.plato_id).precio_centimos, 0),
    alergenos_marcados: enOrden(alergenos_marcados), alergenos_activos: [],
    lineas: lineas.map((l, i) => ({
      id: numero * 100 + i, plato_id: l.plato_id, nombre: platoPorId(l.plato_id).nombre, cantidad: l.cantidad,
      precio_centimos: platoPorId(l.plato_id).precio_centimos, nota: l.nota, ...analizar(l.nota), revisar: false, avisos: [],
    })),
    ...extra,
  })
  base.pedidos.push(pedido)
  return pedido
}

// Los 11 pedidos de hoy: 8 servidos, que solo se ven en el panel, y 3 activos. El histórico no se guarda.
function sembrar() {
  const base = { fecha: hoy(), siguiente: 1833, pedidos: [] }
  for (const [mesa, platos, nota, estado, minutos] of [
    [1, [[9, 2], [20, 2]], '', 'servido', 110],
    [5, [[1, 1], [8, 1], [18, 1]], '', 'servido', 100],
    [12, [[10, 2], [19, 2]], '', 'servido', 90],
    [3, [[3, 1], [11, 2]], '', 'servido', 80],
    [9, [[4, 1], [12, 1], [19, 1]], '', 'servido', 70],
    [14, [[2, 1], [7, 2], [20, 2]], '', 'servido', 60],
    [6, [[13, 2], [15, 1]], '', 'servido', 50],
    [8, [[1, 1], [9, 1], [20, 1]], '', 'servido', 40],
    [2, [[19, 2]], '', 'listo', 18],
    [7, [[9, 1]], 'poco hecho', 'preparando', 12],
    [11, [[10, 1]], '', 'recibido', 4],
  ]) {
    const momento = new Date(Date.now() - minutos * 60_000).toISOString()
    nuevoPedido(base, { mesa, alergenos_marcados: [], lineas: platos.map(([plato_id, cantidad]) => ({ plato_id, cantidad, nota })) }, { estado, creado_en: momento, enviado_en: momento })
  }
  return base
}

function leerBase() {
  const base = JSON.parse(localStorage.getItem(GUARDADO))
  return base?.fecha === hoy() ? base : sembrar()
}

const fallo = (status, codigo, error) => Object.assign(new Error(error), { status, codigo })
const noValidos = () => fallo(400, 'datos_no_validos', 'Revisa los datos e inténtalo de nuevo.')
const entero = (n, max) => Number.isInteger(n) && n >= 1 && n <= max

function buscar(base, codigo, { enCocina = false } = {}) {
  const pedido = base.pedidos.find((p) => p.codigo === codigo)
  if (!pedido || (enCocina && pedido.estado === 'borrador')) throw fallo(404, 'pedido_no_existe', 'Este pedido ya no existe.')
  return pedido
}

function crear(base, cuerpo) {
  if (!entero(cuerpo.mesa, MESAS)) throw fallo(404, 'mesa_no_existe', 'Esta mesa no existe. Pide ayuda al personal.')
  const lineasBien = entero(cuerpo.lineas.length, 20) && cuerpo.lineas.every((l) => entero(l.cantidad, 20) && l.nota.length <= 200)
  if (!lineasBien || !cuerpo.alergenos_marcados.every((c) => CODIGOS.includes(c))) throw noValidos()
  if (!cuerpo.lineas.every((l) => platoPorId(l.plato_id))) throw fallo(404, 'plato_no_existe', 'Este plato no existe.')
  return nuevoPedido(base, cuerpo)
}

function corregir(pedido, correcciones) {
  if (pedido.estado !== 'borrador') throw fallo(409, 'pedido_ya_enviado', 'Este pedido ya se ha enviado a cocina.')
  for (const c of correcciones) {
    if (!pedido.lineas.some((l) => l.id === c.linea_id && l.detecciones.some((d) => d.alergeno === c.alergeno))) {
      throw fallo(400, 'correccion_no_valida', 'Esa corrección no es válida.')
    }
    if (pedido.alergenos_marcados.includes(c.alergeno)) {
      throw fallo(409, 'alergeno_marcado', `Has marcado ${nombre(c.alergeno)} en tu lista de alergias. Si no es una alergia, desmárcala allí.`)
    }
  }
  for (const linea of pedido.lineas) {
    for (const d of linea.detecciones) d.corregida = correcciones.some((c) => c.linea_id === linea.id && c.alergeno === d.alergeno)
  }
  return decidir(pedido)
}

function confirmar(pedido, acepta) {
  if (pedido.estado !== 'borrador') return pedido
  if (pedido.requiere_aviso && !acepta) throw fallo(409, 'aviso_sin_aceptar', 'Tu pedido tiene avisos de alergia. Revísalos antes de enviarlo.')
  return Object.assign(pedido, { estado: 'recibido', enviado_en: new Date().toISOString() })
}

const enCocina = (base) =>
  base.pedidos
    .filter((p) => ['recibido', 'preparando', 'listo'].includes(p.estado))
    .sort((a, b) =>
      b.requiere_aviso - a.requiere_aviso ||
      Boolean(a.aviso_visto_en) - Boolean(b.aviso_visto_en) ||
      a.enviado_en.localeCompare(b.enviado_en) ||
      a.numero - b.numero)

const TRANSICIONES = { recibido: ['preparando', 'anulado'], preparando: ['listo', 'anulado'], listo: ['servido'] }

function cambiarEstado(base, codigo, estado) {
  if (!['recibido', 'preparando', 'listo', 'servido', 'anulado'].includes(estado)) throw noValidos()
  const pedido = buscar(base, codigo, { enCocina: true })
  if (pedido.estado === estado) return pedido
  if (!TRANSICIONES[pedido.estado]?.includes(estado)) throw fallo(409, 'transicion_no_valida', 'Esta comanda ya no admite ese cambio.')
  if (pedido.requiere_aviso && !pedido.aviso_visto_en) throw fallo(409, 'aviso_sin_ver', 'Marca el aviso de alergia como visto antes de continuar.')
  return Object.assign(pedido, { estado })
}

function marcarVisto(pedido) {
  if (!pedido.requiere_aviso) throw fallo(409, 'sin_aviso', 'Esta comanda no tiene avisos de alergia.')
  pedido.aviso_visto_en ??= new Date().toISOString()
  return pedido
}

// --- Asistente ---

function responderAsistente({ pregunta, plato_id }) {
  if (!entero(pregunta?.trim().length, 300)) throw noValidos()
  if (plato_id != null && !platoPorId(plato_id)) throw fallo(404, 'plato_no_existe', 'Este plato no existe.')
  let texto = normalizar(pregunta)
  const [alias, id] = PLATOS.flatMap((p) => p.alias.map((a) => [a, p.publico.id]))
    .filter(([a]) => new RegExp(`\\b${a}\\b`).test(texto))
    .sort(([a], [b]) => b.length - a.length)[0] ?? ['', plato_id]
  texto = texto.replace(alias, ' ')
  const plato = platoPorId(id)
  const alergenos = detectar(texto).map((d) => d.alergeno)
  const contesta = (tipo, respuesta) => ({ tipo, respuesta, plato_id: plato?.id ?? null, alergenos, modo: 'diccionario' })
  const nombres = (codigos) => codigos.map(nombre).join(', ')
  const fin = 'Confírmalo con el personal.'

  if (plato?.ficha_revisada && alergenos.length) {
    const frases = alergenos.map((a) => avisosDe({ plato_id: plato.id, nota: '', detecciones: [], sin_entender: null }, [a])[0]?.mensaje ?? `La ficha no indica ${nombre(a)}.`)
    return contesta('alergenos', `${plato.nombre}. ${frases.join(' ')} ${fin}`)
  }
  if (plato?.ficha_revisada && /alergen|ingrediente|que (?:lleva|contiene|tiene)/.test(texto)) {
    const indica = plato.alergenos.length ? `La ficha indica: ${nombres(plato.alergenos)}.` : 'La ficha no indica ninguno de los 14 alérgenos.'
    const trazas = plato.trazas.length ? ` Posibles trazas: ${nombres(plato.trazas)}.` : ''
    return contesta('ficha', `${plato.nombre}. ${indica}${trazas} ${fin}`)
  }
  if (!plato && alergenos.length && /que platos|carta/.test(texto)) {
    const cuales = (filtro) => PLATOS.map((p) => p.publico).filter(filtro).map((p) => p.nombre).join(', ')
    const frases = alergenos.map((a) => {
      const con = cuales((p) => p.alergenos.includes(a))
      const trazas = cuales((p) => p.trazas.includes(a))
      return `La ficha indica ${nombre(a)}: ${con}.${trazas && ` Posibles trazas: ${trazas}.`}`
    })
    return contesta('lista', `${frases.join(' ')} No consta: ${cuales((p) => !p.ficha_revisada)}. ${fin}`)
  }
  return contesta('no_consta', 'No consta, pregunta en cocina.')
}

// --- Panel ---
// "Hoy" sale de los pedidos guardados. Rentabilidad, chatbot y previsión son una SIMULACIÓN:
// un histórico fijo que no cambia con los pedidos. Las cuentas de verdad las hace el backend.

// Por id de plato, del seed de plan.md: coste en céntimos y unidades de un día normal.
const COSTES = [240, 210, 160, 430, 620, 410, 420, 710, 980, 460, 310, 360, 170, 190, 180, 120, 80, 40, 70, 130]
const BASES = [12, 8, 5, 7, 6, 5, 7, 6, 10, 10, 5, 7, 9, 4, 5, 4, 3, 25, 30, 12]
const FACTOR_DIA = [1.2, 0.7, 0.8, 0.9, 1, 1.3, 1.5] // de domingo a sábado

const sinIva = (centimos) => Math.round(centimos / 1.1)
const margenUnidad = (id, precio) => sinIva(precio) - COSTES[id - 1]
const vendidasAlDia = (id, dia) => Math.round(BASES[id - 1] * FACTOR_DIA[dia] * (id === 7 && dia === 2 ? 2 : 1))

function ventasDeHoy(base) {
  const sumar = (lineas, valor) => lineas.reduce((suma, l) => suma + l.cantidad * valor(l), 0)
  const margen = (lineas) => sumar(lineas, (l) => margenUnidad(l.plato_id, l.precio_centimos))
  const pedidos = base.pedidos
    .filter((p) => !['borrador', 'anulado'].includes(p.estado))
    .sort((a, b) => b.enviado_en.localeCompare(a.enviado_en) || b.numero - a.numero)
  const lineas = pedidos.flatMap((p) => p.lineas)
  return {
    fecha: base.fecha,
    pedidos: pedidos.length,
    ventas_centimos: sumar(lineas, (l) => sinIva(l.precio_centimos)),
    margen_centimos: margen(lineas),
    ultimas: pedidos.slice(0, 5).map((p) => ({
      numero: p.numero, mesa: p.mesa, enviado_en: p.enviado_en,
      resumen: p.lineas.map((l) => l.nombre + (l.cantidad > 1 ? ` x${l.cantidad}` : '')).join(', '),
      margen_centimos: margen(p.lineas),
    })),
  }
}

function rentabilidad(dia_semana, orden) {
  const campo = { margen_total: 'margen_total_centimos', margen_unidad: 'margen_unidad_centimos', unidades: 'unidades' }[orden]
  if (!campo || (dia_semana !== null && !DIAS[dia_semana])) throw noValidos()
  const dias = dia_semana === null ? [0, 1, 2, 3, 4, 5, 6] : [dia_semana]
  const platos = PLATOS.map(({ publico: { id, nombre, precio_centimos } }) => {
    const unidades = 4 * dias.reduce((suma, dia) => suma + vendidasAlDia(id, dia), 0)
    const margen = margenUnidad(id, precio_centimos)
    return {
      plato_id: id, nombre, unidades, ventas_centimos: unidades * sinIva(precio_centimos),
      margen_unidad_centimos: margen, margen_total_centimos: unidades * margen,
    }
  })
  const hasta = hoyEnMadrid()
  return { desde: sumarDias(hasta, -27), hasta, dia_semana, orden, platos: platos.sort((a, b) => b[campo] - a[campo]) }
}

// Aquí no hay IA: `modo` es siempre "diccionario".
function responderChat({ pregunta }) {
  if (!entero(pregunta?.trim().length, 300)) throw noValidos()
  const texto = normalizar(pregunta)
  const dia = DIAS.findIndex((d) => texto.includes(normalizar(d).replace(/(sabado|domingo)s/, '$1')))
  const orden = /por unidad/.test(texto) ? 'margen_unidad' : /vend/.test(texto) ? 'unidades' : /rentable|margen/.test(texto) ? 'margen_total' : null
  if (!orden) {
    return {
      respuesta: 'Puedo decirte qué platos dejan más margen o se venden más, en general o un día de la semana.',
      consulta: null, platos: [], modo: 'diccionario',
    }
  }
  const dia_semana = dia < 0 ? null : dia
  const platos = rentabilidad(dia_semana, orden).platos.slice(0, 3)
  const [{ nombre: plato, unidades, margen_total_centimos, margen_unidad_centimos }] = platos
  const cuando = dia_semana === null ? 'En los últimos 28 días' : `Los ${DIAS[dia]} de los últimos 28 días`
  const frase = {
    margen_total: `el plato con más margen total es ${plato}: ${euros(margen_total_centimos)} con ${textoUnidades(unidades)}.`,
    margen_unidad: `el plato con más margen por unidad es ${plato}: ${euros(margen_unidad_centimos)} por unidad y ${textoUnidades(unidades)}.`,
    unidades: `el plato más vendido es ${plato}: ${textoUnidades(unidades)} y ${euros(margen_total_centimos)} de margen total.`,
  }[orden]
  return { respuesta: `${cuando}, ${frase}`, consulta: { dia_semana, orden }, platos, modo: 'diccionario' }
}

function prevision(fecha) {
  const hoyMadrid = hoyEnMadrid()
  if (![0, 1, 2, 3, 4, 5, 6].some((dias) => sumarDias(hoyMadrid, dias) === fecha)) throw noValidos()
  const dia_semana = new Date(fecha).getUTCDay()
  const platos = PLATOS.map(({ publico: { id, nombre } }) => {
    const unidades = [0.9, 1, 1.1, 1].map((variacion) => Math.round(vendidasAlDia(id, dia_semana) * variacion))
    const media = unidades.reduce((a, b) => a + b) / 4
    return { plato_id: id, nombre, unidades, media, preparar: Math.ceil(media) }
  })
  return {
    fecha, dia_semana,
    fechas_usadas: [7, 14, 21, 28].map((dias) => sumarDias(fecha, -dias)),
    platos: platos.sort((a, b) => b.preparar - a.preparar),
  }
}

// --- Rutas ---

function atender(base, metodo, ruta, cuerpo, clave) {
  const [camino, consulta] = ruta.split('?')
  const parametros = new URLSearchParams(consulta)
  const [zona, a, b, c] = camino.slice(1).split('/')
  if (['cocina', 'demo', 'panel'].includes(zona) && clave !== CLAVE) throw fallo(401, 'clave_incorrecta', 'La clave no es correcta.')
  switch (`${metodo} ${zona}`) {
    case 'GET carta':
      return { restaurante_id: 'lacomanda', restaurante: 'La Comanda', mesas: MESAS, alergenos: ALERGENOS, categorias: CATEGORIAS, platos: PLATOS.map((p) => p.publico) }
    case 'POST asistente':
      return responderAsistente(cuerpo)
    case 'GET pedidos':
      return buscar(base, a)
    case 'PUT pedidos':
      return corregir(buscar(base, a), cuerpo.correcciones)
    case 'POST pedidos':
      return b === 'confirmar' ? confirmar(buscar(base, a), cuerpo.acepta_avisos) : crear(base, cuerpo)
    case 'GET cocina':
      return { pedidos: enCocina(base) }
    case 'POST cocina':
      if (c === 'aviso-visto') return marcarVisto(buscar(base, b, { enCocina: true }))
      break
    case 'PATCH cocina':
      return cambiarEstado(base, b, cuerpo.estado)
    case 'GET panel': {
      if (a === 'prevision') return prevision(parametros.get('fecha') ?? sumarDias(hoyEnMadrid(), 1))
      const dia = parametros.get('dia_semana')
      return { hoy: ventasDeHoy(base), rentabilidad: rentabilidad(dia === null ? null : Number(dia), parametros.get('orden') ?? 'margen_total') }
    }
    case 'POST panel':
      if (a === 'chat') return responderChat(cuerpo)
      break
    case 'POST demo':
      if (cuerpo?.confirmar !== true) throw noValidos()
      Object.assign(base, sembrar())
      return { ok: true }
  }
  throw fallo(404, 'ruta_no_encontrada', 'No encontrado.')
}

export async function responder(metodo, ruta, cuerpo, clave) {
  await new Promise((seguir) => setTimeout(seguir, 200))
  const base = leerBase()
  try {
    const datos = atender(base, metodo, ruta, cuerpo, clave)
    localStorage.setItem(GUARDADO, JSON.stringify(base))
    return { status: 200, datos: structuredClone(datos) }
  } catch (error) {
    if (!error.codigo) throw error
    return { status: error.status, datos: { error: error.message, codigo: error.codigo } }
  }
}
