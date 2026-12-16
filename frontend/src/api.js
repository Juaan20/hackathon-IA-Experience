// Único interruptor del mock: con false, todo va a /api/... y mock.js no entra en el paquete.
export const USAR_MOCK = false

// Etapa 5: restaurante de la página abierta (/r/:rid/...). null = las rutas /api sin restaurante.
// Lo fija la página con fijarRestaurante; así los componentes no tienen que pasarlo.
let restaurante = null
export const fijarRestaurante = (rid) => {
  restaurante = rid || null
}
const conRestaurante = (ruta) => (restaurante ? `/r/${restaurante}${ruta}` : ruta)
// La cuenta de cocina (usuario y contraseña) es una por restaurante: se guarda por separado.
const CLAVE = () => (restaurante ? `comanda:cocina:${restaurante}` : 'comanda:cocina')

export const hayClave = () => sessionStorage.getItem(CLAVE()) !== null
export const guardarClave = (usuario, clave) => sessionStorage.setItem(CLAVE(), JSON.stringify({ usuario, clave }))

async function enviar(metodo, ruta, cuerpo, acceso) {
  if (USAR_MOCK) return (await import('./mock.js')).responder(metodo, ruta, cuerpo, acceso?.clave)
  const respuesta = await fetch(`/api${ruta}`, {
    method: metodo,
    headers: {
      ...(cuerpo && { 'Content-Type': 'application/json' }),
      ...(acceso && { 'X-Usuario': acceso.usuario, 'X-Clave': acceso.clave }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000),
  })
  return { status: respuesta.status, datos: await respuesta.json().catch(() => null) }
}

// Los errores de la API llevan `codigo` y su texto en `message`; los de red no llevan `codigo`.
async function pedir(metodo, ruta, cuerpo, acceso) {
  const { status, datos } = await enviar(metodo, ruta, cuerpo, acceso)
  if (status >= 400 || !datos) throw Object.assign(new Error(datos?.error), { status, codigo: datos?.codigo })
  return datos
}

// Cocina: añade X-Clave y, si la clave no vale, la borra y avisa a PuertaClave.
async function pedirConClave(metodo, ruta, cuerpo) {
  const guardada = CLAVE()
  const texto = sessionStorage.getItem(guardada)
  const acceso = texto ? JSON.parse(texto) : { usuario: '', clave: '' }
  try {
    return await pedir(metodo, ruta, cuerpo, acceso)
  } catch (error) {
    if (error.status === 401 && sessionStorage.getItem(guardada) === texto) {
      sessionStorage.removeItem(guardada)
      window.dispatchEvent(new Event('clave-incorrecta'))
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
export const urlQr = (mesa, rid = restaurante) => (USAR_MOCK ? null : `/api${rid ? `/r/${rid}` : ''}/mesas/${mesa}/qr`)

export const leerCarta = () => pedir('GET', conRestaurante('/carta'))
export const preguntarAsistente = ({ pregunta, plato_id = null, sin_ia = false }) =>
  pedir('POST', conRestaurante('/asistente'), { pregunta, plato_id, sin_ia })

export const crearPedido = ({ mesa, alergenos_marcados, sin_ia = false, lineas }) =>
  pedir('POST', conRestaurante('/pedidos'), { mesa, alergenos_marcados, sin_ia, lineas })
export const corregirPedido = (codigo, correcciones) =>
  pedir('PUT', `/pedidos/${codigo}/correcciones`, { correcciones })
export const confirmarPedido = (codigo, acepta_avisos) =>
  pedir('POST', `/pedidos/${codigo}/confirmar`, { acepta_avisos })
export const leerPedido = (codigo) => pedir('GET', `/pedidos/${codigo}`)

export const leerCocina = () => pedirConClave('GET', conRestaurante('/cocina/pedidos'))
export const marcarAvisoVisto = (codigo) => pedirConClave('POST', conRestaurante(`/cocina/pedidos/${codigo}/aviso-visto`))
export const cambiarEstado = (codigo, estado) => pedirConClave('PATCH', conRestaurante(`/cocina/pedidos/${codigo}`), { estado })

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
export const guardarRestaurante = ({ nombre, mesas }) => pedirComoDueno('PUT', '/dueno/restaurante', { nombre, mesas })
export const guardarClaveCocina = ({ usuario, clave }) => pedirComoDueno('PUT', '/dueno/clave-cocina', { usuario, clave })
export const leerCartaDueno = () => pedirComoDueno('GET', '/dueno/carta')
export const crearCategoria = (nombre) => pedirComoDueno('POST', '/dueno/categorias', { nombre })
export const renombrarCategoria = (id, nombre) => pedirComoDueno('PUT', `/dueno/categorias/${id}`, { nombre })
export const redactarCorreo = ({ objetivo, destinatario }) => pedirComoDueno('POST', '/dueno/correos/borrador', { objetivo, destinatario })
export const guardarPlato = (plato, id = null) =>
  pedirComoDueno(id === null ? 'POST' : 'PUT', id === null ? '/dueno/platos' : `/dueno/platos/${id}`, plato)
