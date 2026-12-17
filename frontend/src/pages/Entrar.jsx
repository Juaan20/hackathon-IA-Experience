import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Sparkles, TriangleAlert } from 'lucide-react'
import { entrar, leerCuenta, registrar } from '../api.js'
import AlergenoIcono from '../components/AlergenoIcono.jsx'
import AvisoApp from '../components/AvisoApp.jsx'
import { mensajeDe } from '../formato.js'

// Solo se vuelve a rutas de la propia web.
const destino = (volver) => (volver?.startsWith('/') && !volver.startsWith('//') ? volver : '/panel')

// Etapa 10: campos y botón propios de la portada (cristal oscuro y violeta de Bloop).
const campoEntrada =
  'mt-1.5 min-h-12 w-full rounded-xl border border-control bg-black/30 px-3.5 text-base text-tinta placeholder:text-tinta-suave transition-[border-color,box-shadow] duration-200 hover:border-control focus:border-boli focus:shadow-[0_0_0_4px_rgb(124_108_248/0.25)] focus:outline-none focus-visible:outline-none'

function Campo({ etiqueta, ...props }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-tinta">{etiqueta}</span>
      <input className={campoEntrada} required {...props} />
    </label>
  )
}

// Retraso de la animación de entrada de cada pieza (solo con movimiento permitido: ver index.css).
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
    <main className="tema-personal entrada relative isolate min-h-dvh overflow-hidden bg-barra text-tinta">
      <title>{nueva ? 'Crear cuenta - La Comanda' : 'Entrar - La Comanda'}</title>
      <div aria-hidden="true" className="entrada-fondo" />

      <div className="relative mx-auto grid min-h-dvh max-w-6xl content-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-x-14 lg:gap-y-8 lg:py-14">
        {/* Marca y frase */}
        <header className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="entrada-aparece inline-flex min-h-8 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 text-sm font-semibold text-tinta-suave backdrop-blur" style={retraso(0)}>
            <Sparkles aria-hidden="true" className="size-4 text-boli" />
            Carta QR con IA para restaurantes
          </p>
          <h1 className="entrada-aparece entrada-marca titular mt-5 text-[clamp(3.5rem,13vw,6.75rem)] leading-[0.88]" style={retraso(80)}>
            La Comanda
          </h1>
          <p className="entrada-aparece mt-5 max-w-[34rem] text-lg leading-relaxed text-tinta sm:text-xl" style={retraso(200)}>
            El cliente escribe su alergia como le sale. La IA la entiende y cocina recibe el aviso en rojo
            antes de empezar el plato.
          </p>
          <p className="entrada-aparece mt-3 max-w-[34rem] leading-relaxed text-tinta-suave" style={retraso(280)}>
            Carta, cocina, TPV con cobro y un panel que te cuenta cómo va el día.
          </p>
        </header>

        {/* Escena: la nota del cliente, el plato marcado y la comanda roja de cocina */}
        <Escena />

        {/* Acceso */}
        <section
          aria-labelledby="titulo-acceso"
          className="entrada-aparece entrada-tarjeta relative w-full max-w-md rounded-3xl p-6 sm:p-8 lg:col-start-1 lg:row-start-2 lg:self-start"
          style={retraso(360)}
        >
          <h2 id="titulo-acceso" className="titular text-3xl">{nueva ? 'Crea la cuenta de tu restaurante' : 'Entra en tu restaurante'}</h2>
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
              className="entrada-boton relative min-h-12 w-full overflow-hidden rounded-xl px-5 text-lg font-bold text-white transition-[transform,box-shadow,filter] duration-200 active:translate-y-px disabled:cursor-wait disabled:opacity-70"
            >
              {nueva ? 'Crear cuenta' : 'Entrar'}
            </button>
          </form>
          <p className="mt-5 text-center text-tinta-suave">
            {nueva ? (
              <>¿Ya tienes cuenta? <Link to="/entrar" className="inline-block min-h-11 py-2.5 font-semibold text-boli underline underline-offset-4 hover:text-white">Entra</Link></>
            ) : (
              <>¿Aún no tienes cuenta? <Link to="/registro" className="inline-block min-h-11 py-2.5 font-semibold text-boli underline underline-offset-4 hover:text-white">Créala</Link></>
            )}
          </p>
        </section>
      </div>
    </main>
  )
}

// Composición decorativa hecha con HTML y CSS: cuenta la idea de la app de un vistazo.
// Todo es aria-hidden: lo que dice ya está escrito en la frase de la portada.
function Escena() {
  return (
    <div aria-hidden="true" className="entrada-escena relative mx-auto h-[35.5rem] w-full max-w-[22rem] select-none sm:h-[34rem] sm:max-w-[31rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[33rem] lg:self-center">
      <div className="entrada-halo" />

      {/* Pictogramas flotando */}
      <span className="entrada-flota absolute top-[30%] right-3 sm:top-2 sm:right-10" style={retraso(1900)}>
        <AlergenoIcono codigo="gluten" nombre="Gluten" tamano="lg" decorativo className="shadow-lg ring-4 ring-white/10" />
      </span>
      <span className="entrada-flota absolute top-[47%] right-10 sm:top-[44%] sm:right-auto sm:-left-4" style={retraso(2100)}>
        <AlergenoIcono codigo="pescado" nombre="Pescado" tamano="lg" decorativo className="shadow-lg ring-4 ring-white/10" />
      </span>
      <span className="entrada-flota absolute right-2 bottom-[46%] hidden sm:block" style={retraso(2300)}>
        <AlergenoIcono codigo="leche" nombre="Leche" tamano="md" decorativo className="shadow-lg ring-4 ring-white/10" />
      </span>
      <span className="entrada-flota absolute bottom-1 left-16 hidden sm:block" style={retraso(2500)}>
        <AlergenoIcono codigo="huevos" nombre="Huevos" tamano="md" decorativo className="shadow-lg ring-4 ring-white/10" />
      </span>

      {/* El móvil del cliente, con la carta clara de siempre */}
      <div className="entrada-movil absolute top-6 left-1 w-[14rem] sm:left-8 sm:w-[17.5rem]" style={retraso(250)}>
        <div className="overflow-hidden rounded-[1.6rem] bg-barra">
          <div className="bg-boli px-3.5 pt-6 pb-3.5 text-white">
            <span className="absolute top-2.5 left-1/2 h-1.5 w-14 -translate-x-1/2 rounded-full bg-black/40" />
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-bold">Mesa 4</span>
              <span className="text-xs font-bold opacity-90">ES</span>
            </div>
            <p className="titular mt-2 text-2xl leading-none">Casa Lola</p>
          </div>

          <div className="space-y-2.5 p-2.5">
            <div className="entrada-pieza rounded-xl bg-papel p-3 shadow-sm" style={retraso(700)}>
              <p className="text-[0.7rem] font-bold text-tinta-suave">Tu nota para cocina</p>
              <p className="entrada-nota mt-0.5 font-boli text-[1.15rem] leading-snug text-boli sm:text-[1.3rem]">
                Mi hija no puede tomar{' '}
                <span className="rodeado mx-1.5">
                  nada del mar
                  <svg viewBox="0 0 100 40" preserveAspectRatio="none">
                    <path pathLength="1" d="M18 7C45-1 92 2 97 18c4 15-35 21-58 19C15 35 1 28 4 17 7 8 30 3 60 5" />
                  </svg>
                </span>
              </p>
            </div>

            <div className="entrada-pieza rounded-xl bg-papel p-2.5 shadow-sm" style={retraso(1050)}>
              <div className="flex gap-2.5">
                <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-boli-claro/60">
                  <img src="/platos/7.svg" alt="" className="size-12" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm leading-tight font-bold">Arroz meloso de setas</span>
                    <span className="shrink-0 text-sm font-bold whitespace-nowrap tabular-nums">15,00 €</span>
                  </div>
                  <div className="mt-1.5 flex gap-1">
                    <AlergenoIcono codigo="crustaceos" nombre="Crustáceos" tamano="sm" decorativo className="ring-2 ring-alergia ring-offset-1" />
                    <AlergenoIcono codigo="leche" nombre="Leche" tamano="sm" decorativo />
                  </div>
                </div>
              </div>
              <p className="entrada-alerta mt-2 flex items-center gap-1.5 rounded-lg bg-alergia px-2.5 py-1.5 text-[0.8rem] leading-tight font-bold text-white" style={retraso(1500)}>
                <TriangleAlert className="size-4 shrink-0" />
                Contiene crustáceos: fumet de gamba
              </p>
            </div>

            <div className="entrada-pieza hidden gap-2.5 rounded-xl bg-papel p-2.5 opacity-90 shadow-sm sm:flex" style={retraso(1250)}>
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-boli-claro/60">
                <img src="/platos/6.svg" alt="" className="size-9" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm leading-tight font-bold">Tomate y burrata</span>
                  <span className="shrink-0 text-sm font-bold whitespace-nowrap tabular-nums">11,00 €</span>
                </div>
                <div className="mt-1 flex gap-1">
                  <AlergenoIcono codigo="leche" nombre="Leche" tamano="sm" decorativo />
                  <AlergenoIcono codigo="frutos_cascara" nombre="Frutos de cáscara" tamano="sm" decorativo />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-boli px-3 py-2.5 text-sm font-bold text-white">
              <span>Revisar pedido</span>
              <span className="grid size-6 place-items-center rounded-full bg-white text-xs text-boli">2</span>
            </div>
          </div>
        </div>
      </div>

      {/* Chispa de la IA */}
      <div className="entrada-chispa absolute top-0 right-0 flex items-center gap-2 rounded-full border border-white/15 bg-[#1b1835]/85 px-3 py-2 text-xs font-bold text-white shadow-xl backdrop-blur-md sm:top-[24%] sm:text-sm" style={retraso(1650)}>
        <span className="grid size-6 place-items-center rounded-full bg-linear-to-br from-[#8b7bff] to-[#4f8dff]">
          <Sparkles className="size-3.5" />
        </span>
        La IA ha leído la nota
      </div>

      {/* Comanda roja de cocina */}
      <div className="entrada-ticket absolute right-0 bottom-0 w-[11rem] sm:right-2 sm:bottom-8 sm:w-[14.5rem]" style={retraso(2000)}>
        <div className="entrada-ticket-papel rounded-t-xl bg-[#d01b22] p-3.5 pb-6 text-white sm:p-4 sm:pb-7">
          <div className="flex items-baseline justify-between">
            <span className="titular text-2xl leading-none sm:text-3xl">Mesa 4</span>
            <span className="text-xs font-bold tabular-nums opacity-90">21:42</span>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 rounded-md bg-white px-2 py-1.5 text-[0.8rem] font-extrabold whitespace-nowrap text-[#b3141a] sm:text-sm">
            <TriangleAlert className="size-4 shrink-0" />
            Aviso de alergia
          </p>
          <p className="mt-2.5 text-sm leading-tight font-bold">1 × Arroz meloso de setas</p>
          <p className="mt-0.5 text-xs leading-snug">Crustáceos (fumet de gamba)</p>
          <p className="mt-2 rounded-md bg-white px-2 py-1 font-boli text-base leading-tight text-[#1f3fbf]">«nada del mar»</p>
        </div>
      </div>
    </div>
  )
}
