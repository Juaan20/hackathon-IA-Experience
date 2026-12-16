const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const formatoHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const formatoLista = new Intl.ListFormat('es')

export const euros = (centimos) => formatoEuros.format(centimos / 100)
export const hora = (iso) => formatoHora.format(new Date(iso))
export const unirConY = (textos) => formatoLista.format(textos)

// `alergenos` es la lista de la carta. Si aún no ha llegado, se ve el código en lugar de nada.
export const nombresDe = (codigos, alergenos) =>
  codigos.map((codigo) => alergenos?.find((a) => a.codigo === codigo)?.nombre ?? codigo)

export const mensajeDe = (error, porDefecto) => (error.codigo && error.message) || porDefecto
