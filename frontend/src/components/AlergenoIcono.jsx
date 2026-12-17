import { PICTOGRAMAS } from './pictogramasAlergenos.js'

const TAMANOS = { sm: 'size-6 [&_svg]:size-3.5', md: 'size-8 [&_svg]:size-5', lg: 'size-12 [&_svg]:size-7' }

/**
 * Pictograma de un alérgeno. `nombre` es su nombre visible (de la carta, ya traducido si hace falta):
 * se usa como texto accesible y como tooltip. Con `decorativo`, el nombre ya está escrito al lado.
 */
export default function AlergenoIcono({ codigo, nombre, tamano = 'md', decorativo = false, className = '' }) {
  const pictograma = PICTOGRAMAS[codigo]
  if (!pictograma) return null
  const { Icono, color } = pictograma
  return (
    <span
      role={decorativo ? undefined : 'img'}
      aria-label={decorativo ? undefined : nombre}
      aria-hidden={decorativo || undefined}
      title={nombre}
      style={{ backgroundColor: color }}
      className={`inline-grid shrink-0 place-items-center rounded-full text-white ${TAMANOS[tamano]} ${className}`}
    >
      <Icono aria-hidden="true" strokeWidth={2.25} />
    </span>
  )
}
