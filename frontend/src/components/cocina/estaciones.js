import { cambiarEstado, cambiarEstadoBarra, marcarAvisoVisto, marcarAvisoVistoBarra } from '../../api.js'

// Cocina y barra (F32) usan la misma comanda; cambia qué estado mueven y a qué rutas llaman.
export const ESTACIONES = {
  cocina: {
    campo: 'estado',
    siguiente: { recibido: ['preparando', 'Empezar a preparar'], preparando: ['listo', 'Listo'], listo: ['servido', 'Servido'] },
    cambiar: cambiarEstado,
    verAviso: marcarAvisoVisto,
    puedeAnular: true,
    otra: 'barra',
  },
  barra: {
    campo: 'estado_barra',
    siguiente: { recibido: ['listo', 'Listo'], listo: ['servido', 'Servido'] },
    cambiar: cambiarEstadoBarra,
    verAviso: marcarAvisoVistoBarra,
    puedeAnular: false,
    otra: 'cocina',
  },
}
