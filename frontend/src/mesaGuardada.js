// Lo que recuerda este móvil de una mesa: { fecha, codigos, alergenos }. Solo vale para hoy.
const clave = (mesa) => `comanda:mesa:${mesa}`
const hoy = () => new Date().toLocaleDateString('sv-SE')

export function leerMesa(mesa) {
  try {
    const guardado = JSON.parse(localStorage.getItem(clave(mesa)))
    if (guardado?.fecha === hoy()) return guardado
  } catch {
    // JSON roto: se trata como vacío
  }
  localStorage.removeItem(clave(mesa))
  return { fecha: hoy(), codigos: [], alergenos: [] }
}

// Parte siempre de lo guardado: puede haber otra pestaña abierta con la misma mesa.
export function guardarMesa(mesa, cambio) {
  localStorage.setItem(clave(mesa), JSON.stringify({ ...leerMesa(mesa), ...cambio }))
}
