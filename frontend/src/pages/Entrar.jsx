import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { entrar, leerCuenta, registrar } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import { botonPrincipal, campo } from '../estilos.js'
import { mensajeDe } from '../formato.js'

// Solo se vuelve a rutas de la propia web.
const destino = (volver) => (volver?.startsWith('/') && !volver.startsWith('//') ? volver : '/panel')

function Campo({ etiqueta, ...props }) {
  return (
    <label className="block">
      <span className="font-semibold">{etiqueta}</span>
      <input className={`mt-1 ${campo}`} required {...props} />
    </label>
  )
}

// /, /entrar y /registro (etapa 5). `nueva`: formulario de registro. Con la sesión ya abierta, entra directo.
export default function Entrar({ nueva = false }) {
  const navegar = useNavigate()
  const [parametros] = useSearchParams()
  const [comprobando, setComprobando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let vigente = true
    leerCuenta().then(
      () => vigente && navegar(destino(parametros.get('volver')), { replace: true }),
      () => vigente && setComprobando(false),
    )
    return () => { vigente = false }
  }, [navegar, parametros])

  async function enviar(evento) {
    evento.preventDefault()
    const datos = Object.fromEntries(new FormData(evento.currentTarget))
    setOcupado(true)
    setError(null)
    try {
      if (nueva) await registrar({ ...datos, mesas: Number(datos.mesas) })
      else await entrar(datos)
      navegar(nueva ? '/dueno/carta' : destino(parametros.get('volver')), { replace: true })
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido conectar. Inténtalo de nuevo.'))
      setOcupado(false)
    }
  }

  if (comprobando) return <main role="status" aria-label="Comprobando la sesión" className="min-h-dvh" />

  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <title>{nueva ? 'Crear cuenta - La Comanda' : 'Entrar - La Comanda'}</title>
      <h1 className="titular text-titulo">{nueva ? 'Crea la cuenta de tu restaurante' : 'Entra en tu restaurante'}</h1>
      <form onSubmit={enviar} className="mt-5 space-y-3">
        <Campo etiqueta="Email" name="email" type="email" autoComplete="email" maxLength={120} />
        <Campo
          etiqueta="Contraseña"
          name="password"
          type="password"
          autoComplete={nueva ? 'new-password' : 'current-password'}
          minLength={nueva ? 10 : undefined}
          maxLength={200}
        />
        {nueva && (
          <>
            <p className="text-sm text-tinta-suave">Mínimo 10 caracteres.</p>
            <Campo etiqueta="Nombre del restaurante" name="restaurante" maxLength={60} autoComplete="organization" />
            <Campo etiqueta="Número de mesas" name="mesas" type="number" min={1} max={100} defaultValue={10} inputMode="numeric" />
          </>
        )}
        {error && <AvisoApp>{error}</AvisoApp>}
        <button disabled={ocupado} className={botonPrincipal}>{nueva ? 'Crear cuenta' : 'Entrar'}</button>
      </form>
      <p className="mt-5 text-center">
        {nueva ? (
          <>¿Ya tienes cuenta? <Link to="/entrar" className="font-semibold text-boli underline">Entra</Link></>
        ) : (
          <>¿Aún no tienes cuenta? <Link to="/registro" className="font-semibold text-boli underline">Créala</Link></>
        )}
      </p>
    </main>
  )
}
