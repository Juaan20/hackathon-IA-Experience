import { CookingPot, KeyRound, MonitorSmartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { guardarClave, hayClave, leerPuesto } from '../api.js'
import { botonPrincipal, campo } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import AvisoApp from './AvisoApp.jsx'

// Etapa 9: textos de cada tipo de puesto. Cada puesto entra con su enlace y su propio código.
const PUESTOS = {
  tpv: { titulo: 'TPV', acceso: 'Acceso del TPV', Icono: MonitorSmartphone, explicacion: 'Escribe el código de este TPV. Te lo da el responsable del restaurante desde Ajustes → Puestos de trabajo.' },
  cocina: { titulo: 'Cocina', acceso: 'Acceso de cocina', Icono: CookingPot, explicacion: 'Escribe el código de cocina. Te lo da el responsable del restaurante desde Ajustes → Puestos de trabajo.' },
}

// Pide el código del puesto y lo comprueba con GET /puesto. Vuelve a aparecer si cualquier llamada
// de ese puesto recibe un 401 (por ejemplo, porque el dueño ha cambiado el código).
// `estacion`: 'tpv' o 'cocina' (la barra se lleva desde el TPV).
export default function PuertaClave({ estacion = 'cocina', children }) {
  const puesto = PUESTOS[estacion] ?? PUESTOS.cocina
  const [abierta, setAbierta] = useState(() => hayClave(estacion))
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cerrar = (evento) => {
      if (evento.detail && evento.detail !== estacion) return
      setAbierta(false)
      setError('El código no es correcto o ha cambiado. Pídeselo al responsable y escríbelo de nuevo.')
    }
    window.addEventListener('clave-incorrecta', cerrar)
    return () => window.removeEventListener('clave-incorrecta', cerrar)
  }, [estacion])

  async function entrar(evento) {
    evento.preventDefault()
    setOcupado(true)
    setError(null)
    const datos = new FormData(evento.currentTarget)
    guardarClave(datos.get('clave'), estacion)
    try {
      await leerPuesto(estacion)
      setAbierta(true)
    } catch (fallo) {
      setError(
        fallo.status === 401
          ? 'El código no es correcto. Revisa que sea el de este puesto y vuelve a escribirlo.'
          : mensajeDe(fallo, 'No se ha podido comprobar el acceso. Inténtalo de nuevo.'),
      )
    } finally {
      setOcupado(false)
    }
  }

  if (abierta) return children
  const { Icono } = puesto
  return (
    <div className="tema-personal grid min-h-dvh place-items-center bg-sol px-4 py-12 text-tinta">
      <title>{`${puesto.titulo} - La Comanda`}</title>
      <main className="w-full max-w-sm rounded-2xl bg-papel p-7">
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-sol text-tinta">
          <Icono className="size-6" />
        </span>
        <h1 className="titular mt-4 text-titulo">{puesto.acceso}</h1>
        <p className="mt-1 text-tinta-suave">{puesto.explicacion}</p>
        <form onSubmit={entrar} className="mt-5 space-y-3">
          <label htmlFor="clave" className="flex items-center gap-2 font-semibold">
            <KeyRound aria-hidden="true" className="size-4 text-tinta-suave" />
            Código
          </label>
          <input id="clave" name="clave" type="password" autoComplete="current-password" required className={campo} />
          {error && <AvisoApp>{error}</AvisoApp>}
          <button disabled={ocupado} className={botonPrincipal}>Entrar</button>
        </form>
      </main>
    </div>
  )
}
