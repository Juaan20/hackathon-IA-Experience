// Líneas de un Pedido con menús del día (F33).
// La línea del plato oculto «Menú del día» abre un grupo; sus platos (a 0 €) van detrás (plan 13.3).
export const esCabeceraMenu = (l) => l.menu_dia && (l.destino === 'ninguno' || l.precio_centimos > 0)

// Separa las líneas sueltas de los menús, en el mismo orden que el pedido en curso del móvil.
export function agruparLineas(lineas) {
  const sueltas = []
  const menus = []
  for (const linea of lineas) {
    if (esCabeceraMenu(linea)) menus.push({ cabecera: linea, platos: [] })
    else if (linea.menu_dia && menus.length) menus.at(-1).platos.push(linea)
    else sueltas.push(linea)
  }
  return { sueltas, menus }
}
