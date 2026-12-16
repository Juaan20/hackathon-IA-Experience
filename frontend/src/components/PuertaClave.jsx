import { useEffect, useState } from 'react'
import { guardarClave, hayClave, leerCocina } from '../api.js'
import { botonPrincipal, campo } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import AvisoApp from './AvisoApp.jsx'

// Pide la clave del personal. Vuelve a aparecer si cualquier llamada con clave recibe un 401.
export default function PuertaClave({ children }) {
  const [abierta, setAbierta] = useState(hayClave)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cerrar = () => {
      setAbierta(false)
      setError('La clave no es correcta. Escríbela de nuevo.')
    }
    window.addEventListener('clave-incorrecta', cerrar)
    return () => window.removeEventListener('clave-incorrecta', cerrar)
  }, [])

  async function entrar(evento) {
    evento.preventDefault()
    setOcupado(true)
    setError(null)
    guardarClave(new FormData(evento.currentTarget).get('clave').trim())
    try {
      await leerCocina() // no hay ruta para comprobar la clave: sirve cualquiera que la pida
      setAbierta(true)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido comprobar la clave. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  if (abierta) return children
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="titular text-titulo">Acceso del personal</h1>
      <form onSubmit={entrar} className="mt-5 space-y-3">
        <label htmlFor="clave" className="block font-semibold">Clave de acceso</label>
        <input id="clave" name="clave" type="password" autoComplete="current-password" required className={campo} />
        {error && <AvisoApp>{error}</AvisoApp>}
        <button disabled={ocupado} className={botonPrincipal}>Entrar</button>
      </form>
    </main>
  )
}
