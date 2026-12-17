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
