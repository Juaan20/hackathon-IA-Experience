import { CookingPot, ExternalLink, LayoutDashboard, LogOut, MonitorSmartphone, QrCode, Settings, Store, UtensilsCrossed } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { salir } from '../../api.js'
import BotonTema from '../BotonTema.jsx'

// Etapa 9: menú del jefe, agrupado. Operaciones abre las pantallas de los puestos en otra pestaña.
const grupos = (rid) => [
  { titulo: 'General', apartados: [{ a: '/panel', texto: 'Panel', Icono: LayoutDashboard }] },
  {
    titulo: 'Gestión',
    apartados: [
      { a: '/dueno/carta', texto: 'Carta', Icono: UtensilsCrossed, activo: (ruta, ver) => ruta === '/dueno/carta' && ver !== 'qr' && ver !== 'mesas' },
      { a: '/dueno/carta?ver=qr', texto: 'Mesas y QR', Icono: QrCode, activo: (ruta, ver) => ruta === '/dueno/carta' && (ver === 'qr' || ver === 'mesas') },
    ],
  },
  {
    titulo: 'Operaciones',
    apartados: [
      { a: `/r/${rid}/tpv`, texto: 'Abrir TPV', Icono: MonitorSmartphone, fuera: true },
      { a: `/r/${rid}/cocina`, texto: 'Abrir cocina', Icono: CookingPot, fuera: true },
    ],
  },
  { titulo: 'Administración', apartados: [{ a: '/dueno/ajustes', texto: 'Ajustes', Icono: Settings }] },
]

const iniciales = (nombre) =>
  nombre.split(/\s+/).filter((p) => /^\p{Lu}/u.test(p)).slice(0, 2).map((p) => p[0]).join('') || nombre.slice(0, 2).toUpperCase()

// Estructura de las páginas del dueño: menú a la izquierda (arriba en el móvil) y el contenido al lado.
export default function MenuDueno({ cuenta, children }) {
  const { pathname, search } = useLocation()
  const navegar = useNavigate()
  const ver = new URLSearchParams(search).get('ver')
  const { id, nombre, logo } = cuenta.restaurante

  async function cerrarSesion() {
    try {
      await salir()
    } finally {
      navegar('/entrar')
    }
  }

  return (
    <div className="tema-personal min-h-dvh bg-barra text-tinta md:flex">
      <aside className="border-b border-linea bg-barra md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:border-r md:border-b-0 print:hidden">
        <div className="flex items-center gap-3 px-3 pt-3 md:m-3 md:mb-1 md:rounded-lg md:border md:border-linea md:bg-papel md:px-3 md:py-2.5">
          {logo ? (
            <img src={logo} alt="" className="size-8 shrink-0 rounded-full bg-boli-claro object-cover" />
          ) : (
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-boli-claro text-boli">
              <Store className="size-4" />
            </span>
          )}
          <div className="min-w-0 leading-tight">
            <p className="truncate font-bold">{nombre}</p>
            <p className="truncate text-sm text-tinta-suave">Restaurante</p>
          </div>
          <BotonTema className="-my-1 ml-auto text-boli hover:bg-boli-claro" />
        </div>

        <nav aria-label="Menú del dueño" className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-1 md:flex-col md:gap-5 md:overflow-y-auto md:py-3">
          {grupos(id).map((grupo) => (
            <div key={grupo.titulo} className="contents md:block">
              <p className="mb-1 hidden px-4 text-xs font-semibold text-tinta-suave md:block">{grupo.titulo}</p>
              <ul className="contents md:block md:space-y-0.5">
                {grupo.apartados.map((apartado) => (
                  <li key={apartado.a} className="shrink-0">
                    <Apartado {...apartado} activo={apartado.fuera ? false : apartado.activo ? apartado.activo(pathname, ver) : pathname === apartado.a} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="hidden shrink-0 border-t border-linea p-3 md:block">
          <div className="flex items-center gap-2.5 px-1.5 py-1.5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-sol text-sm font-bold text-tinta">
              {iniciales(nombre)}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold">{nombre}</p>
              <p className="truncate text-sm text-tinta-suave">{cuenta.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={cerrarSesion}
            className="mt-1 flex min-h-11 w-full items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-tinta-suave transition-colors hover:bg-boli-claro hover:text-tinta"
          >
            <LogOut aria-hidden="true" className="size-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

function Apartado({ a, texto, Icono, activo, fuera = false }) {
  return (
    <Link
      to={a}
      aria-current={activo ? 'page' : undefined}
      {...(fuera && { target: '_blank', rel: 'noopener' })}
      className={`relative flex min-h-11 items-center gap-2.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
        activo ? 'bg-sol text-tinta' : 'text-tinta-suave hover:bg-boli-claro hover:text-tinta'
      }`}
    >
      <Icono aria-hidden="true" className={`size-4 shrink-0 ${activo ? 'text-boli' : ''}`} />
      {texto}
      {fuera && (
        <>
          <ExternalLink aria-hidden="true" className="ml-auto size-3.5 opacity-70" />
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </>
      )}
    </Link>
  )
}
