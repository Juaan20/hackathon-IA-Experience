import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { TriangleAlert } from 'lucide-react'
import { entrar, leerCuenta, registrar } from '../api.js'
import BotonTema from '../components/BotonTema.jsx'
import AvisoApp from '../components/AvisoApp.jsx'
import NotaResaltada from '../components/NotaResaltada.jsx'
import { botonPrincipal, campo } from '../estilos.js'
import { mensajeDe } from '../formato.js'

// Solo se vuelve a rutas de la propia web.
const destino = (volver) => (volver?.startsWith('/') && !volver.startsWith('//') ? volver : '/panel')

function Campo({ etiqueta, ...props }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-tinta">{etiqueta}</span>
      <input className={`mt-1.5 ${campo}`} required {...props} />
    </label>
  )
}

// Retraso de la animación de entrada de cada pieza (ver index.css).
const retraso = (ms) => ({ '--retraso': `${ms}ms` })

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

  if (comprobando) return <main role="status" aria-label="Comprobando la sesión" className="tema-personal min-h-dvh bg-barra" />

  return (
    <main className="tema-personal relative grid min-h-dvh bg-barra text-tinta lg:grid-cols-[1fr_1.1fr]">
      <title>{nueva ? 'Crear cuenta - La Comanda' : 'Entrar - La Comanda'}</title>

      <BotonTema className="absolute top-4 left-4 z-10 text-boli hover:bg-boli-claro sm:left-8" />
      <div className="mx-auto flex w-full max-w-xl flex-col justify-center gap-9 px-5 py-10 sm:px-10">
        <header>
          <h1 className="titular text-[clamp(2.3rem,10vw,4.25rem)] leading-none font-light">
            <span className="linea-sube"><span>La</span></span>{' '}
            <span className="linea-sube"><span style={retraso(140)}>Comanda</span></span>
          </h1>
          <p className="aparece mt-5 text-lg leading-relaxed" style={retraso(350)}>
            El cliente escribe su alergia como le sale. La IA la entiende y cocina recibe el aviso en rojo
            antes de empezar el plato.
          </p>
        </header>

        <section aria-labelledby="titulo-acceso" className="aparece" style={retraso(450)}>
          <h2 id="titulo-acceso" className="titular text-2xl">{nueva ? 'Crea la cuenta de tu restaurante' : 'Entra en tu restaurante'}</h2>
          <p className="mt-1.5 text-tinta-suave">
            {nueva ? 'En unos minutos tienes la carta QR en tus mesas.' : 'Panel, carta, TPV y cocina con una sola cuenta.'}
          </p>
          <form onSubmit={enviar} className="mt-6 space-y-4">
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
                <p className="-mt-2 text-sm text-tinta-suave">Mínimo 10 caracteres.</p>
                <Campo etiqueta="Nombre del restaurante" name="restaurante" maxLength={60} autoComplete="organization" />
                <Campo etiqueta="Número de mesas" name="mesas" type="number" min={1} max={100} defaultValue={10} inputMode="numeric" />
              </>
            )}
            {error && <AvisoApp>{error}</AvisoApp>}
            <button
              disabled={ocupado}
              className={`${botonPrincipal} disabled:cursor-wait disabled:opacity-70`}
            >
              {nueva ? 'Crear cuenta' : 'Entrar'}
            </button>
          </form>
          <p className="mt-5 text-center text-tinta-suave">
            {nueva ? (
              <>¿Ya tienes cuenta? <Link to="/entrar" className="inline-block min-h-11 py-2.5 font-semibold text-boli underline underline-offset-4 hover:text-boli-fuerte">Entra</Link></>
            ) : (
              <>¿Aún no tienes cuenta? <Link to="/registro" className="inline-block min-h-11 py-2.5 font-semibold text-boli underline underline-offset-4 hover:text-boli-fuerte">Créala</Link></>
            )}
          </p>
        </section>
      </div>

      <Escena />
    </main>
  )
}

const NOTA = 'es alérgica a la leche'

// Decorativa: un plato de brasa y la comanda roja que recibe cocina. Lo que dice ya está escrito en la frase de al lado.
function Escena() {
  return (
    <div aria-hidden="true" className="relative isolate hidden overflow-hidden select-none lg:block">
      <img src="/fotos/entrecot.jpg" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="tique-cae absolute right-[10%] bottom-[12%] w-80" style={retraso(700)}>
        <div className="rotate-4 drop-shadow-[0_26px_30px_rgb(28_14_8/0.6)]">
          <div className="tique bg-alergia p-6 pb-10 text-white">
            <p className="flex items-baseline justify-between"><span className="titular text-3xl">Mesa 4</span><span className="font-bold tabular-nums">13:42</span></p>
            <p className="mt-4 flex items-center gap-2 text-xl font-bold"><TriangleAlert className="size-6 shrink-0" />Aviso de alergia</p>
            <p className="mt-2 text-lg font-semibold">1 × Croquetas de jamón</p>
            <p className="nota-escrita mt-3 rounded-md bg-white px-4 py-2 font-boli text-2xl text-boligrafo">
              <NotaResaltada nota={NOTA} detecciones={[{ inicio: NOTA.indexOf('leche'), fin: NOTA.length, corregida: false }]} />
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
