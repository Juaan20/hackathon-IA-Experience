// Único interruptor del mock: con false, todo va a /api/... y mock.js no entra en el paquete.
export const USAR_MOCK = false

const CLAVE = 'comanda:clave'

export const hayClave = () => sessionStorage.getItem(CLAVE) !== null
export const guardarClave = (clave) => sessionStorage.setItem(CLAVE, clave)

async function enviar(metodo, ruta, cuerpo, clave) {
  if (USAR_MOCK) return (await import('./mock.js')).responder(metodo, ruta, cuerpo, clave)
  const respuesta = await fetch(`/api${ruta}`, {
    method: metodo,
    headers: {
      ...(cuerpo && { 'Content-Type': 'application/json' }),
      ...(clave != null && { 'X-Clave': clave }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000),
  })
  return { status: respuesta.status, datos: await respuesta.json().catch(() => null) }
}

// Los errores de la API llevan `codigo` y su texto en `message`; los de red no llevan `codigo`.
async function pedir(metodo, ruta, cuerpo, clave) {
  const { status, datos } = await enviar(metodo, ruta, cuerpo, clave)
  if (status >= 400 || !datos) throw Object.assign(new Error(datos?.error), { status, codigo: datos?.codigo })
  return datos
}

// Cocina y panel: añade X-Clave y, si la clave no vale, la borra y avisa a PuertaClave.
async function pedirConClave(metodo, ruta, cuerpo) {
  const clave = sessionStorage.getItem(CLAVE) ?? ''
  try {
    return await pedir(metodo, ruta, cuerpo, clave)
  } catch (error) {
    if (error.status === 401 && sessionStorage.getItem(CLAVE) === clave) {
      sessionStorage.removeItem(CLAVE)
      window.dispatchEvent(new Event('clave-incorrecta'))
    }
    throw error
  }
}

// Con el mock no hay servidor que genere el QR.
export const urlQr = (mesa) => (USAR_MOCK ? null : `/api/mesas/${mesa}/qr`)

export const leerCarta = () => pedir('GET', '/carta')
export const preguntarAsistente = ({ pregunta, plato_id = null, sin_ia = false }) =>
  pedir('POST', '/asistente', { pregunta, plato_id, sin_ia })

export const crearPedido = ({ mesa, alergenos_marcados, sin_ia = false, lineas }) =>
  pedir('POST', '/pedidos', { mesa, alergenos_marcados, sin_ia, lineas })
export const corregirPedido = (codigo, correcciones) =>
  pedir('PUT', `/pedidos/${codigo}/correcciones`, { correcciones })
export const confirmarPedido = (codigo, acepta_avisos) =>
  pedir('POST', `/pedidos/${codigo}/confirmar`, { acepta_avisos })
export const leerPedido = (codigo) => pedir('GET', `/pedidos/${codigo}`)

export const leerCocina = () => pedirConClave('GET', '/cocina/pedidos')
export const marcarAvisoVisto = (codigo) => pedirConClave('POST', `/cocina/pedidos/${codigo}/aviso-visto`)
export const cambiarEstado = (codigo, estado) => pedirConClave('PATCH', `/cocina/pedidos/${codigo}`, { estado })
export const reiniciarDemo = () => pedirConClave('POST', '/demo/reiniciar', { confirmar: true })

// `dia_semana`: de 0 (domingo) a 6 (sábado), o null para todos los días.
export function leerPanel({ dia_semana = null, orden = 'margen_total' } = {}) {
  const filtros = new URLSearchParams({ orden })
  if (dia_semana !== null) filtros.set('dia_semana', dia_semana)
  return pedirConClave('GET', `/panel?${filtros}`)
}
export const preguntarChat = ({ pregunta, sin_ia = false }) => pedirConClave('POST', '/panel/chat', { pregunta, sin_ia })
export const leerPrevision = (fecha) => pedirConClave('GET', `/panel/prevision?fecha=${fecha}`)
