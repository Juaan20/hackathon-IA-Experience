// Lo que recuerda este móvil de una mesa: { fecha, codigos, alergenos, preguntado }. Solo vale para hoy.
// `preguntado` (F26): ya se ha contestado «¿Alguien de la mesa tiene alguna alergia?».
const clave = (mesa) => `comanda:mesa:${mesa}`
const hoy = () => new Date().toLocaleDateString('sv-SE')

export function leerMesa(mesa) {
  try {
    const guardado = JSON.parse(localStorage.getItem(clave(mesa)))
    if (guardado?.fecha === hoy()) return { preguntado: false, ...guardado }
  } catch {
    // JSON roto: se trata como vacío
  }
  localStorage.removeItem(clave(mesa))
  return { fecha: hoy(), codigos: [], alergenos: [], dieta: null, preguntado: false }
}

// Etapa 8: token de la mesa (parámetro k del QR). Se guarda aparte y sin fecha: un QR impreso vale meses.
// Si la URL trae uno con la forma correcta, se queda ese; si no, el que ya se tenía.
const claveToken = (mesa) => `comanda:token:${mesa}`
export function tokenDeMesa(mesa, deLaUrl) {
  if (typeof deLaUrl === 'string' && /^[A-Za-z0-9_-]{22}$/.test(deLaUrl)) localStorage.setItem(claveToken(mesa), deLaUrl)
  return localStorage.getItem(claveToken(mesa))
}

// Parte siempre de lo guardado: puede haber otra pestaña abierta con la misma mesa.
export function guardarMesa(mesa, cambio) {
  localStorage.setItem(clave(mesa), JSON.stringify({ ...leerMesa(mesa), ...cambio }))
}

// Etapa 10 (plan 18): token de sesión de la mesa abierta, por mesa. Solo vale hasta que se cobra o se cierra la mesa.
const claveSesion = (mesa) => `comanda:sesion:${mesa}`
export const sesionDeMesa = (mesa) => localStorage.getItem(claveSesion(mesa))
export const guardarSesionMesa = (mesa, sesion) => localStorage.setItem(claveSesion(mesa), sesion)

// La mesa se ha cerrado: se olvidan la sesión y el token del QR, así que para volver a pedir hay que escanearlo otra vez.
export function olvidarSesionMesa(mesa) {
  localStorage.removeItem(claveSesion(mesa))
  localStorage.removeItem(claveToken(mesa))
}
