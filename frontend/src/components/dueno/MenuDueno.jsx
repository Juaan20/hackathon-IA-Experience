import { NavLink, useNavigate } from 'react-router'
import { salir } from '../../api.js'
import { botonTexto } from '../../estilos.js'

const enlace = ({ isActive }) =>
  `inline-flex min-h-11 items-center rounded-lg px-3 font-semibold ${isActive ? 'bg-boli text-white' : 'text-boli hover:bg-boli-claro'}`

// Cabecera de las páginas del dueño: su restaurante y a dónde puede ir.
export default function MenuDueno({ cuenta }) {
  const navegar = useNavigate()
  const { id, nombre } = cuenta.restaurante

  async function cerrar() {
    try {
      await salir()
    } finally {
      navegar('/entrar')
    }
  }

  return (
    <header className="bg-papel print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-3 py-2 sm:px-4">
        <p className="titular mr-auto text-2xl">{nombre}</p>
        <nav aria-label="Menú del dueño" className="flex flex-wrap gap-1">
          <NavLink to="/dueno/carta" className={enlace}>Carta</NavLink>
          <NavLink to="/dueno/ajustes" className={enlace}>Mesas y cocina</NavLink>
          <NavLink to="/panel" className={enlace}>Panel</NavLink>
          <NavLink to={`/r/${id}/cocina`} className={enlace}>Cocina</NavLink>
        </nav>
        <button type="button" onClick={cerrar} className={botonTexto}>Salir</button>
      </div>
    </header>
  )
}
