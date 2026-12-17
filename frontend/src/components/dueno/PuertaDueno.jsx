import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { leerCuenta } from '../../api.js'
import { mensajeDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'

// Páginas del dueño (etapa 5): sin sesión, o si caduca, lleva a /entrar y vuelve aquí después.
// `children` recibe la cuenta y una función para volver a leerla tras guardar cambios.
export default function PuertaDueno({ children }) {
  const { pathname } = useLocation()
  const [cuenta, setCuenta] = useState(null)
  const [estado, setEstado] = useState('cargando') // cargando | lista | fuera | error
  const [error, setError] = useState(null)

  const cargar = () =>
    leerCuenta().then(
      (leida) => {
        setCuenta(leida)
        setEstado('lista')
      },
      (fallo) => {
        if (fallo.codigo === 'sesion_no_valida') return setEstado('fuera')
        setError(mensajeDe(fallo, 'No se ha podido abrir tu cuenta. Inténtalo de nuevo.'))
        setEstado('error')
      },
    )

  useEffect(() => {
    cargar()
    const fuera = () => setEstado('fuera')
    window.addEventListener('sesion-caducada', fuera)
    return () => window.removeEventListener('sesion-caducada', fuera)
  }, [])

  if (estado === 'fuera') return <Navigate to={`/entrar?volver=${encodeURIComponent(pathname)}`} replace />
  if (estado === 'error') return <div className="tema-personal min-h-dvh bg-barra"><main className="mx-auto max-w-sm px-4 py-12"><AvisoApp>{error}</AvisoApp></main></div>
  if (estado === 'cargando') return <div className="tema-personal min-h-dvh bg-barra"><main role="status" aria-label="Cargando tu cuenta" className="mx-auto h-40 max-w-sm" /></div>
  return children(cuenta, cargar)
}
