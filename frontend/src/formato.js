const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const formatoMargen = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', signDisplay: 'exceptZero' })
const formatoHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const formatoDia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const formatoDiaSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' })
const formatoMadrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' })
const formatoLista = new Intl.ListFormat('es')

export const euros = (centimos) => formatoEuros.format(centimos / 100)
export const margenConSigno = (centimos) => formatoMargen.format(centimos / 100)
export const unidades = (n) => `${n} ${n === 1 ? 'unidad' : 'unidades'}`
export const hora = (iso) => formatoHora.format(new Date(iso))
export const unirConY = (textos) => formatoLista.format(textos)

// `alergenos` es la lista de la carta. Si aún no ha llegado, se ve el código en lugar de nada.
export const nombresDe = (codigos, alergenos) =>
  codigos.map((codigo) => alergenos?.find((a) => a.codigo === codigo)?.nombre ?? codigo)

export const mensajeDe = (error, porDefecto) => (error.codigo && error.message) || porDefecto

// Días: cadenas YYYY-MM-DD, como en la API. DIAS usa el mismo orden que `dia_semana`.
export const DIAS = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados']
export const diaYMes = (fecha) => formatoDia.format(new Date(fecha))
export const diaCompleto = (fecha) => `${formatoDiaSemana.format(new Date(fecha))} ${diaYMes(fecha)}`
export function sumarDias(fecha, dias) {
  const dia = new Date(fecha)
  dia.setUTCDate(dia.getUTCDate() + dias)
  return dia.toISOString().slice(0, 10)
}
export const hoyEnMadrid = () => formatoMadrid.format(new Date())
