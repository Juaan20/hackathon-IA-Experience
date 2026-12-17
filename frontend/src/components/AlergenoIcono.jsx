import { Bean, Droplets, Egg, Fish, Flower2, Leaf, Milk, Nut, Shell, Shrimp, Sprout, Squirrel, Wheat, Wine } from 'lucide-react'

// F27: pictogramas propios de los 14 alérgenos (no son los oficiales). Cada uno con su icono y su color.
// Los colores son oscuros para que el icono blanco tenga contraste suficiente.
export const PICTOGRAMAS = {
  gluten: { Icono: Wheat, color: '#9a6b00' },
  crustaceos: { Icono: Shrimp, color: '#b3401e' },
  huevos: { Icono: Egg, color: '#a36b00' },
  pescado: { Icono: Fish, color: '#1d5fa8' },
  cacahuetes: { Icono: Nut, color: '#7a4a1f' },
  soja: { Icono: Bean, color: '#4d7a1f' },
  leche: { Icono: Milk, color: '#2f6f9a' },
  frutos_cascara: { Icono: Squirrel, color: '#8a4b2a' },
  apio: { Icono: Leaf, color: '#2e7d32' },
  mostaza: { Icono: Flower2, color: '#8a7400' },
  sesamo: { Icono: Droplets, color: '#7d6a3a' },
  sulfitos: { Icono: Wine, color: '#7b1f4b' },
  altramuces: { Icono: Sprout, color: '#5b6b12' },
  moluscos: { Icono: Shell, color: '#3d5a80' },
}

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
