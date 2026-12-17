import { Salad, Vegan } from 'lucide-react'

// Pictogramas de dieta, con el mismo estilo que los de alérgenos (círculo de color e icono blanco).
// Va aparte de los 14 alérgenos: no son alergias y no se mezclan con sus avisos.
export const DIETAS = {
  vegano: { Icono: Vegan, color: '#2f6f4e' },
  vegetariano: { Icono: Salad, color: '#7a5a1f' },
}

const TAMANOS = { sm: 'size-6 [&_svg]:size-3.5', md: 'size-8 [&_svg]:size-5', lg: 'size-12 [&_svg]:size-7' }

/** Pictograma de dieta. `nombre` es el texto accesible y el tooltip (ya traducido). */
export default function DietaIcono({ codigo, nombre, tamano = 'md', decorativo = false, className = '' }) {
  const dieta = DIETAS[codigo]
  if (!dieta) return null
  const { Icono, color } = dieta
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
