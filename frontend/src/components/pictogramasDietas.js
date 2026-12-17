import { Salad, Vegan } from 'lucide-react'

// Pictogramas de dieta, con el mismo estilo que los de alérgenos (círculo de color e icono blanco).
// Va aparte de los 14 alérgenos: no son alergias y no se mezclan con sus avisos.
export const DIETAS = {
  vegano: { Icono: Vegan, color: '#2f6f4e' },
  vegetariano: { Icono: Salad, color: '#7a5a1f' },
}
