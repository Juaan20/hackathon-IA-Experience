import { useEffect, useState } from 'react'
import { guardarClave, hayClave, leerCocina } from '../api.js'
import { botonPrincipal, campo } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import AvisoApp from './AvisoApp.jsx'

// Pide el usuario y la contraseña de cocina. Vuelve a aparecer si cualquier llamada de cocina recibe un 401.
export default function PuertaClave({ children }) {
  const [abierta, setAbierta] = useState(hayClave)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cerrar = () => {
      setAbierta(false)
      setError('El usuario o la contraseña no son correctos. Escríbelos de nuevo.')
    }
    window.addEventListener('clave-incorrecta', cerrar)
    return () => window.removeEventListener('clave-incorrecta', cerrar)
  }, [])

  async function entrar(evento) {
    evento.preventDefault()
    setOcupado(true)
    setError(null)
    const datos = new FormData(evento.currentTarget)
    guardarClave(datos.get('usuario').trim(), datos.get('clave'))
    try {
      await leerCocina() // no hay ruta para comprobar la clave: sirve cualquiera que la pida
      setAbierta(true)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido comprobar el acceso. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  if (abierta) return children
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <title>Cocina - La Comanda</title>
      <h1 className="titular text-titulo">Acceso de cocina</h1>
      <p className="mt-1 text-tinta-suave">Usa el usuario y la contraseña que te ha dado el responsable del restaurante.</p>
      <form onSubmit={entrar} className="mt-5 space-y-3">
        <label htmlFor="usuario" className="block font-semibold">Usuario</label>
        <input id="usuario" name="usuario" autoComplete="username" autoCapitalize="none" required className={campo} />
        <label htmlFor="clave" className="block font-semibold">Contraseña</label>
        <input id="clave" name="clave" type="password" autoComplete="current-password" required className={campo} />
        {error && <AvisoApp>{error}</AvisoApp>}
        <button disabled={ocupado} className={botonPrincipal}>Entrar</button>
      </form>
    </main>
  )
}
