import { useState } from 'react'
import { marcarAgotado } from '../../api.js'
import { mensajeDe } from '../../formato.js'

// F29: el botón «Agotado / Disponible» de la carta. Reto 4: también lo usa el aviso de «Queda poco» del panel.
export default function BotonAgotado({ plato, alCambiar, alError }) {
  const [ocupado, setOcupado] = useState(false)

  async function cambiarAgotado() {
    setOcupado(true)
    alError(null)
    try {
      const nuevo = await marcarAgotado(plato.id, !plato.agotado)
      alCambiar({ ...nuevo, id: plato.id, agotado: nuevo?.agotado ?? !plato.agotado })
    } catch (fallo) {
      alError(mensajeDe(fallo, 'No se ha podido cambiar. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <button
      type="button"
      aria-pressed={Boolean(plato.agotado)}
      aria-label={`Agotado: ${plato.nombre}`}
      disabled={ocupado}
      onClick={cambiarAgotado}
      className={`min-h-11 w-28 shrink-0 rounded-full border-2 px-2 font-bold active:translate-y-px ${
        plato.agotado ? 'border-tinta bg-tinta text-white hover:bg-tinta-suave' : 'border-control bg-papel text-tinta hover:bg-boli-claro'
      }`}
    >
      {plato.agotado ? 'Agotado' : 'Disponible'}
    </button>
  )
}
