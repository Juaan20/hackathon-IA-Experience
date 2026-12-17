// Único interruptor del mock: con false, todo va a /api/... y mock.js no entra en el paquete.
export const USAR_MOCK = false

// Etapa 5: restaurante de la página abierta (/r/:rid/...). null = las rutas /api sin restaurante.
// Lo fija la página con fijarRestaurante; así los componentes no tienen que pasarlo.
let restaurante = null
// Etapa 8: el id viene de la URL; si no tiene la forma de un id (letras y números), se codifica para que
// no pueda colar «../» y llamar a otra ruta de la API.
export const fijarRestaurante = (rid) => {
  restaurante = rid ? (/^[a-z0-9]{1,40}$/.test(rid) ? rid : encodeURIComponent(rid)) : null
}
// Etapa 8: token de la mesa (va en el QR). Lo fija la página de la mesa y viaja en la cabecera X-Mesa.
let tokenMesa = null
export const fijarTokenMesa = (token) => {
  tokenMesa = token || null
}
// Etapa 10 (plan 18): token de sesión del móvil. Lo da «unirse» con la mesa abierta y viaja en X-Sesion
// al pedir, leer lo pedido por la mesa y llamar al camarero. Deja de valer al cobrar o cerrar la mesa.
let sesionMesa = null
export const fijarSesionMesa = (sesion) => {
  sesionMesa = sesion || null
}
const conRestaurante = (ruta) => (restaurante ? `/r/${restaurante}${ruta}` : ruta)
// Etapa 9: cada puesto (tpv o cocina) tiene su propio código, guardado por restaurante y por tipo.
export const TIPOS_PUESTO = ['tpv', 'cocina']
const CLAVE = (tipo) => (restaurante ? `comanda:${tipo}:${restaurante}` : `comanda:${tipo}`)

export const hayClave = (tipo = 'cocina') => sessionStorage.getItem(CLAVE(tipo)) !== null
export const guardarClave = (clave, tipo = 'cocina') => sessionStorage.setItem(CLAVE(tipo), JSON.stringify({ clave }))

async function enviar(metodo, ruta, cuerpo, acceso) {
  if (USAR_MOCK) return (await import('./mock.js')).responder(metodo, ruta, cuerpo, acceso?.clave)
  const respuesta = await fetch(`/api${ruta}`, {
    method: metodo,
    headers: {
      ...(cuerpo && { 'Content-Type': 'application/json' }),
      ...(acceso?.clave !== undefined && { 'X-Clave': acceso.clave }),
      ...(acceso?.mesa && { 'X-Mesa': acceso.mesa }),
      ...(acceso?.sesion && { 'X-Sesion': acceso.sesion }),
      ...(acceso?.tipo && { 'X-Puesto-Tipo': acceso.tipo }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
    // La sugerencia con foto (etapa 7) puede tardar hasta 15 s en el servidor.
    signal: AbortSignal.timeout(ruta.endsWith('/sugerir') ? 25_000 : 10_000),
  })
  return { status: respuesta.status, datos: await respuesta.json().catch(() => null) }
}

// Los errores de la API llevan `codigo` y su texto en `message`; los de red no llevan `codigo`.
async function pedir(metodo, ruta, cuerpo, acceso) {
  const { status, datos } = await enviar(metodo, ruta, cuerpo, acceso)
  if (status >= 400 || !datos) throw Object.assign(new Error(datos?.error), { status, codigo: datos?.codigo })
  return datos
}

// Puestos (cocina y TPV): añaden X-Clave con el código de ese tipo de puesto.
// Si el código no vale, lo borran y avisan a PuertaClave (evento «clave-incorrecta», con el tipo en `detail`).
async function pedirConClave(metodo, ruta, cuerpo, tipo = 'cocina', extra = {}) {
  const guardada = CLAVE(tipo)
  const texto = sessionStorage.getItem(guardada)
  const acceso = { ...(texto ? JSON.parse(texto) : { clave: '' }), ...extra }
  try {
    return await pedir(metodo, ruta, cuerpo, acceso)
  } catch (error) {
    if (error.status === 401 && sessionStorage.getItem(guardada) === texto) {
      sessionStorage.removeItem(guardada)
      window.dispatchEvent(new CustomEvent('clave-incorrecta', { detail: tipo }))
    }
    throw error
  }
}

// Dueño: la cookie de sesión va sola (misma web). Si caduca, PuertaDueno manda a /entrar.
async function pedirComoDueno(metodo, ruta, cuerpo) {
  try {
    return await pedir(metodo, ruta, cuerpo)
  } catch (error) {
    if (error.codigo === 'sesion_no_valida') window.dispatchEvent(new Event('sesion-caducada'))
    throw error
  }
}

// Con el mock no hay servidor que genere el QR. `rid` permite pedir los QR de otro restaurante (ajustes).
// Etapa 8: el QR de mesa lleva su token secreto, así que solo lo da el servidor al dueño (con su sesión).
export const urlQr = (mesa) => (USAR_MOCK ? null : `/api/dueno/mesas/${mesa}/qr`)
export const urlQrCocina = (rid) => (USAR_MOCK ? null : `/api/r/${rid}/cocina/qr`)

export const leerCarta = () => pedir('GET', conRestaurante('/carta'))
export const preguntarAsistente = ({ pregunta, plato_id = null, sin_ia = false, idioma }) =>
  pedir('POST', conRestaurante('/asistente'), { pregunta, plato_id, sin_ia, ...(idioma && { idioma }) })

// Etapa 10: unirse a la mesa abierta con el token fijo del QR. 201 {sesion, abierta_en};
// 409 mesa_cerrada si nadie la ha abierto (y el restaurante no la abre al escanear).
export const unirseMesa = (mesa) => pedir('POST', conRestaurante(`/mesas/${mesa}/unirse`), undefined, { mesa: tokenMesa })

// Llamadas del móvil con su token de sesión. Si el servidor dice que ya no vale (403 sesion_no_valida: la mesa se ha
// cobrado, cerrado o caducado), se olvida y se avisa a la página con el evento «sesion-mesa-cerrada».
async function pedirEnMesa(metodo, ruta, cuerpo) {
  const sesion = sesionMesa
  try {
    return await pedir(metodo, ruta, cuerpo, { sesion })
  } catch (error) {
    if (error.status === 403 && error.codigo === 'sesion_no_valida' && sesion && sesion === sesionMesa) {
      sesionMesa = null
      window.dispatchEvent(new Event('sesion-mesa-cerrada'))
    }
    throw error
  }
}

// `menus` (F33): [{primero: {plato_id, nota}, segundo: {...}, postre: {...} | null}]
export const crearPedido = ({ mesa, alergenos_marcados, sin_ia = false, lineas, menus = [] }) =>
  pedirEnMesa('POST', conRestaurante('/pedidos'), { mesa, alergenos_marcados, sin_ia, lineas, menus })
export const corregirPedido = (codigo, correcciones) =>
  pedir('PUT', `/pedidos/${codigo}/correcciones`, { correcciones })
export const confirmarPedido = (codigo, acepta_avisos) =>
  pedir('POST', `/pedidos/${codigo}/confirmar`, { acepta_avisos })
export const leerPedido = (codigo) => pedir('GET', `/pedidos/${codigo}`)
// F34: lo pedido hoy por toda la mesa y las llamadas al camarero.
export const leerPedidoMesa = (mesa) => pedirEnMesa('GET', conRestaurante(`/mesas/${mesa}/pedido`))
export const llamar = (mesa, tipo) => pedirEnMesa('POST', conRestaurante(`/mesas/${mesa}/llamadas`), { tipo })

export const leerCocina = () => pedirConClave('GET', conRestaurante('/cocina/pedidos'))
export const marcarAvisoVisto = (codigo) => pedirConClave('POST', conRestaurante(`/cocina/pedidos/${codigo}/aviso-visto`))
export const cambiarEstado = (codigo, estado) => pedirConClave('PATCH', conRestaurante(`/cocina/pedidos/${codigo}`), { estado })
// F32 / plan 17.4: la barra se lleva desde la pestaña Barra del TPV, así que estas llamadas van con el código del TPV.
const puestoBarra = 'tpv'
export const leerBarra = () => pedirConClave('GET', conRestaurante('/barra/pedidos'), undefined, puestoBarra)
export const marcarAvisoVistoBarra = (codigo) => pedirConClave('POST', conRestaurante(`/barra/pedidos/${codigo}/aviso-visto`), undefined, puestoBarra)
export const cambiarEstadoBarra = (codigo, estado) => pedirConClave('PATCH', conRestaurante(`/barra/pedidos/${codigo}`), { estado }, puestoBarra)

// Etapa 9 (plan 17.3): qué puesto es este dispositivo, según su código y su tipo. 200 {id, tipo, nombre}.
export const leerPuesto = (tipo) => pedirConClave('GET', conRestaurante('/puesto'), undefined, tipo, { tipo })
// TPV: plano de sala (como /dueno/sala), cuenta de una mesa, cobro y llamadas atendidas. Solo con código de TPV.
export const leerSalaTpv = () => pedirConClave('GET', conRestaurante('/tpv/sala'), undefined, 'tpv')
export const leerCuentaTpv = (mesa) => pedirConClave('GET', conRestaurante(`/tpv/mesas/${mesa}/cuenta`), undefined, 'tpv')
export const cobrarTpv = (mesa, metodo) => pedirConClave('POST', conRestaurante(`/tpv/mesas/${mesa}/cobrar`), { metodo }, 'tpv')
export const atenderLlamadaTpv = (id) => pedirConClave('PATCH', conRestaurante(`/tpv/llamadas/${id}/atender`), undefined, 'tpv')
// Etapa 10: abrir la mesa al sentar a los clientes (201 o 200 Sesión {id, mesa, abierta_en, abierta_por, moviles})
// y cerrarla sin cobrar (200 {ok: true}; 409 cuenta_pendiente si tiene algo sin cobrar).
export const abrirMesaTpv = (mesa) => pedirConClave('POST', conRestaurante(`/tpv/mesas/${mesa}/abrir`), undefined, 'tpv')
export const cerrarMesaTpv = (mesa) => pedirConClave('POST', conRestaurante(`/tpv/mesas/${mesa}/cerrar`), undefined, 'tpv')

// Panel (etapa 5): con la sesión del dueño. `dia_semana`: de 0 (domingo) a 6 (sábado), o null para todos los días.
export function leerPanel({ dia_semana = null, orden = 'margen_total' } = {}) {
  const filtros = new URLSearchParams({ orden })
  if (dia_semana !== null) filtros.set('dia_semana', dia_semana)
  return pedirComoDueno('GET', `/panel?${filtros}`)
}
export const preguntarChat = ({ pregunta, sin_ia = false }) => pedirComoDueno('POST', '/panel/chat', { pregunta, sin_ia })
export const leerPrevision = (fecha) => pedirComoDueno('GET', `/panel/prevision?fecha=${fecha}`)

// Cuenta y editor del dueño (etapa 5, plan 7.1).
export const registrar = ({ email, password, restaurante: nombre, mesas }) =>
  pedir('POST', '/cuenta/registro', { email, password, restaurante: nombre, mesas })
export const entrar = ({ email, password }) => pedir('POST', '/cuenta/entrar', { email, password })
export const salir = () => pedir('POST', '/cuenta/salir')
export const leerCuenta = () => pedirComoDueno('GET', '/cuenta')
// Solo disponible en desarrollo/demo y para el restaurante de prueba (cuenta.demo_reinicio).
export const reiniciarDemo = () => pedirComoDueno('POST', '/dueno/demo/reiniciar', { confirmar: true })
// Etapa 10: `auto_abrir` (abrir la mesa al escanear el QR) solo se manda si se da; si no, el servidor lo conserva.
export const guardarRestaurante = ({ nombre, mesas, color, lema, auto_abrir }) =>
  pedirComoDueno('PUT', '/dueno/restaurante', { nombre, mesas, color, lema, ...(auto_abrir !== undefined && { auto_abrir }) })
export const subirLogo = (imagen) => pedirComoDueno('PUT', '/dueno/restaurante/logo', { imagen })
export const quitarLogo = () => pedirComoDueno('DELETE', '/dueno/restaurante/logo')
export const guardarZonas = (zonas) => pedirComoDueno('PUT', '/dueno/zonas', { zonas })
// Etapa 8: enlace (con token) de cada mesa y regenerar los QR si se ha filtrado alguno.
export const leerEnlacesMesas = async () => (await pedirComoDueno('GET', '/dueno/mesas/enlaces')).mesas
export const regenerarQr = () => pedirComoDueno('POST', '/dueno/mesas/regenerar-qr')
// F31: plano de sala.
export const leerSala = () => pedirComoDueno('GET', '/dueno/sala')
export const atenderLlamada = (id) => pedirComoDueno('PATCH', `/dueno/llamadas/${id}/atender`)
// F33: menú del día.
export const leerMenuDia = () => pedirComoDueno('GET', '/dueno/menu-dia')
export const guardarMenuDia = (menu) => pedirComoDueno('PUT', '/dueno/menu-dia', menu)
// F25: cuenta de la mesa y cobro ligero.
export const leerCuentas = async () => (await pedirComoDueno('GET', '/dueno/cuentas')).cuentas
export const leerCuentaMesa = (mesa) => pedirComoDueno('GET', `/dueno/mesas/${mesa}/cuenta`)
export const cobrarMesa = (mesa, metodo) => pedirComoDueno('POST', `/dueno/mesas/${mesa}/cobrar`, { metodo })
export const guardarClaveCocina = ({ clave }) => pedirComoDueno('PUT', '/dueno/clave-cocina', { clave })
// Etapa 9: puestos de trabajo (TPV y cocina), cada uno con su nombre, su enlace y su código.
export const leerPuestos = async () => (await pedirComoDueno('GET', '/dueno/puestos')).puestos
export const crearPuesto = ({ tipo, nombre, clave }) => pedirComoDueno('POST', '/dueno/puestos', { tipo, nombre, ...(clave && { clave }) })
export const cambiarPuesto = (id, { nombre, clave }) =>
  pedirComoDueno('PUT', `/dueno/puestos/${id}`, { ...(nombre !== undefined && { nombre }), ...(clave !== undefined && { clave }) })
export const borrarPuesto = (id) => pedirComoDueno('DELETE', `/dueno/puestos/${id}`)
export const leerCartaDueno = () => pedirComoDueno('GET', '/dueno/carta')
export const crearCategoria = (nombre, destino) => pedirComoDueno('POST', '/dueno/categorias', { nombre, destino })
export const renombrarCategoria = (id, nombre, destino) => pedirComoDueno('PUT', `/dueno/categorias/${id}`, { nombre, destino })
// F29
export const marcarAgotado = (id, agotado) => pedirComoDueno('PUT', `/dueno/platos/${id}/agotado`, { agotado })
// Etapa 7 (F37 y F38): foto del plato (data URL) e ingredientes sugeridos con IA o recetario.
export const subirFotoPlato = (id, imagen) => pedirComoDueno('PUT', `/dueno/platos/${id}/foto`, { imagen })
export const quitarFotoPlato = (id) => pedirComoDueno('DELETE', `/dueno/platos/${id}/foto`)
export const sugerirPlato = ({ nombre, imagen }) => pedirComoDueno('POST', '/dueno/platos/sugerir', { nombre, imagen })
export const redactarCorreo = ({ objetivo, destinatario }) => pedirComoDueno('POST', '/dueno/correos/borrador', { objetivo, destinatario })
// Envío real: solo existe si el servidor tiene proveedor configurado (cuenta.correo_envio); confirmar va explícito.
export const enviarCorreo = ({ destinatario, asunto, cuerpo }) => pedirComoDueno('POST', '/dueno/correos/enviar', { destinatario, asunto, cuerpo, confirmar: true })
export const guardarPlato = (plato, id = null) =>
  pedirComoDueno(id === null ? 'POST' : 'PUT', id === null ? '/dueno/platos' : `/dueno/platos/${id}`, plato)
