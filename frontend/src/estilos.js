// Clases de docs/diseno.md que se usan en más de un sitio.
export const botonPrincipal =
  'min-h-12 w-full rounded-full bg-sol px-6 py-1.5 text-lg font-bold text-tinta transition-[background-color,scale] hover:bg-sol-fuerte motion-safe:active:scale-[0.97] disabled:bg-linea'
export const botonSecundario =
  'min-h-12 w-full rounded-full border-2 border-boli bg-papel px-6 py-1.5 text-lg font-bold text-boli transition-[background-color,scale] hover:bg-boli-claro motion-safe:active:scale-[0.97] disabled:border-linea disabled:text-tinta-suave'
export const botonTexto =
  'min-h-11 rounded-full px-3 font-semibold text-boli underline underline-offset-2 hover:bg-boli-claro disabled:text-tinta-suave'
export const campo =
  'min-h-12 w-full rounded-lg border-2 border-control bg-papel px-4 text-base text-tinta placeholder:text-tinta-suave'
export const etiquetaCambio =
  'inline-flex min-h-8 items-center rounded-full bg-boli-claro px-3 font-semibold text-boli'
// F30: colores de marca del restaurante (plan 13). Todos llevan texto blanco encima con contraste AA.
export const COLORES_MARCA = {
  azul: { nombre: 'Azul', fondo: '#1f3fbf' },
  granate: { nombre: 'Granate', fondo: '#8b1e2d' },
  verde: { nombre: 'Verde', fondo: '#1f6b4a' },
  mostaza: { nombre: 'Mostaza', fondo: '#8a6200' },
  teja: { nombre: 'Teja', fondo: '#a9431f' },
  pizarra: { nombre: 'Pizarra', fondo: '#334155' },
}
export const colorDeMarca = (clave) => (COLORES_MARCA[clave] ?? COLORES_MARCA.azul).fondo
export const etiquetaAlergia =
  'inline-flex min-h-8 items-center gap-1.5 rounded-full border-2 border-alergia bg-alergia-claro px-2.5 font-bold text-alergia'
