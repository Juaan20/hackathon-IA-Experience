import { GlassWater, LayoutGrid, MonitorSmartphone, MousePointerClick, Volume2, VolumeX, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import {
  abrirMesaTpv, atenderLlamadaTpv, cerrarMesaTpv, cobrarTpv, fijarRestaurante, leerBarra, leerCarta, leerCuentaTpv, leerPuesto, leerSalaTpv,
} from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import Tablero from '../components/cocina/Tablero.jsx'
import BotonTema from '../components/BotonTema.jsx'
import { guardarSonido, leerSonido, pitar, prepararSonido } from '../components/cocina/pitido.js'
import { useAhora } from '../components/cocina/tiempo.js'
import CuentaMesa from '../components/dueno/CuentaMesa.jsx'
import { ESTADOS_MESA, estadoDe, mesasDe } from '../components/dueno/estadosSala.js'
import { LlamadasMesa, MesasAtencion, PlanoSala, SesionMesa } from '../components/dueno/Sala.jsx'
import PuertaClave from '../components/PuertaClave.jsx'
import { euros, mensajeDe } from '../formato.js'
import { useConsulta } from '../usarConsulta.js'

// Etapa 9 (plan 17): TPV en /r/:rid/tpv (y /tpv, el restaurante de prueba). Entra con el código de un puesto TPV.
// Solo cobra: a la izquierda las mesas y sus llamadas, a la derecha el ticket de la mesa elegida.
export default function Tpv() {
  const { rid } = useParams()
  fijarRestaurante(rid)
  return (
    <PuertaClave estacion="tpv">
      <PantallaTpv />
    </PuertaClave>
  )
}

function PantallaTpv() {
  const { datos: sala, sinConexion, escribir } = useConsulta(() => leerSalaTpv(), 3000)
  // Plan 17.4: pedidos de barra, para el contador de la pestaña y el pitido aunque se esté en Mesas.
  const { datos: barra } = useConsulta(async () => (await leerBarra()).pedidos, 3000)
  const [vista, setVista] = useState('mesas') // mesas | barra
  const [puesto, setPuesto] = useState(null)
  const [restaurante, setRestaurante] = useState(null)
  const [elegida, setElegida] = useState(null)
  const [sonido, setSonido] = useState(leerSonido)
  const ticket = useRef(null)
  const ahora = useAhora()
  // Etapa 10: mesa que se está abriendo o cerrando, y el último error de abrir o cerrar ({mesa, texto}).
  const [enSesion, setEnSesion] = useState(null)
  const [errorSesion, setErrorSesion] = useState(null)

  useEffect(() => {
    leerPuesto('tpv').then(setPuesto, () => {})
    leerCarta().then((carta) => setRestaurante(carta.restaurante), () => {})
  }, [])

  // Pitido si llega una llamada que no estaba: la primera carga no suena.
  const vistas = useRef(null)
  useEffect(() => {
    if (!sala) return
    const ids = mesasDe(sala).flatMap((m) => m.llamadas.map((l) => l.id))
    if (vistas.current && sonido && ids.some((id) => !vistas.current.has(id))) pitar()
    vistas.current = new Set([...(vistas.current ?? []), ...ids])
  }, [sala, sonido])

  // Pitido también por cada pedido de barra nuevo; en la pestaña Barra ya pita el tablero, así que solo en Mesas.
  const vistosBarra = useRef(null)
  useEffect(() => {
    if (!barra) return
    const codigos = barra.map((p) => p.codigo)
    if (vistosBarra.current && sonido && vista === 'mesas' && codigos.some((c) => !vistosBarra.current.has(c))) pitar()
    vistosBarra.current = new Set([...(vistosBarra.current ?? []), ...codigos])
  }, [barra, sonido, vista])
  const pendientesBarra = barra?.filter((p) => p.estado_barra === 'recibido').length ?? 0

  function cambiarSonido() {
    const nuevo = !sonido
    setSonido(nuevo)
    guardarSonido(nuevo)
    if (nuevo) {
      prepararSonido() // el toque desbloquea el audio del navegador
      pitar()
    }
  }

  function elegir(numero) {
    setElegida(numero)
    // En pantallas estrechas el ticket va debajo del plano: se lleva a la vista.
    if (window.matchMedia?.('(max-width: 1023px)').matches) ticket.current?.scrollIntoView?.({ block: 'start' })
  }

  // Plan 18: al cobrar, la sesión de la mesa también se cierra (sesion: null), así que los móviles ya no pueden pedir.
  const cambiarMesa = (numero, cambio) =>
    escribir((previa) => previa && {
      ...previa,
      zonas: previa.zonas.map((z) => ({ ...z, mesas: z.mesas.map((m) => (m.mesa === numero ? cambio(m) : m)) })),
    })

  // Etapa 10 (plan 18): abrir la mesa al sentar a los clientes y cerrarla si se van sin pedir.
  async function abrirMesa(numero) {
    setEnSesion(numero)
    setErrorSesion(null)
    try {
      const { abierta_en, abierta_por, moviles } = await abrirMesaTpv(numero)
      cambiarMesa(numero, (m) => ({ ...m, sesion: { abierta_en, abierta_por, moviles } }))
    } catch (fallo) {
      setErrorSesion({ mesa: numero, texto: mensajeDe(fallo, 'No se ha podido abrir la mesa. Inténtalo de nuevo.') })
    } finally {
      setEnSesion(null)
    }
  }

  async function cerrarMesa(numero) {
    setEnSesion(numero)
    setErrorSesion(null)
    try {
      await cerrarMesaTpv(numero)
      cambiarMesa(numero, (m) => ({ ...m, sesion: null }))
    } catch (fallo) {
      const texto = fallo.codigo === 'cuenta_pendiente'
        ? 'Cobra la cuenta antes de cerrar la mesa.'
        : mensajeDe(fallo, 'No se ha podido cerrar la mesa. Inténtalo de nuevo.')
      setErrorSesion({ mesa: numero, texto })
    } finally {
      setEnSesion(null)
    }
  }

  const mesa = mesasDe(sala).find((m) => m.mesa === elegida)
  const estado = mesa && (ESTADOS_MESA[estadoDe(mesa)] ?? ESTADOS_MESA.libre)
  const nombrePuesto = puesto?.nombre ?? 'TPV'

  return (
    <div className="tema-personal flex min-h-dvh flex-col bg-barra text-tinta lg:h-dvh">
      <title>{`${nombrePuesto} - ${restaurante ?? 'La Comanda'}`}</title>
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-linea px-4 py-2 print:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-boli-claro text-boli">
            <MonitorSmartphone className="size-5" />
          </span>
          <h1 className="min-w-0 truncate text-lg font-bold">
            {nombrePuesto}
            {restaurante && ' '}
            {restaurante && <span className="ml-1 text-base font-semibold text-tinta-suave">{restaurante}</span>}
          </h1>
        </div>
        <div role="tablist" aria-label="Partes del TPV" className="flex gap-1 rounded-full border border-linea bg-papel p-1">
          {[['mesas', 'Mesas', LayoutGrid, 0], ['barra', 'Barra', GlassWater, pendientesBarra]].map(([clave, texto, Icono, cuenta]) => (
            <button
              key={clave}
              type="button"
              role="tab"
              aria-selected={vista === clave}
              onClick={() => setVista(clave)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${
                vista === clave ? 'bg-boli text-white' : 'text-tinta-suave hover:text-tinta'
              }`}
            >
              <Icono aria-hidden="true" className="size-4" />
              {texto}
              {cuenta > 0 && (
                <span className="grid min-w-6 place-items-center rounded-full bg-alergia px-1.5 text-xs font-bold text-white tabular-nums">
                  {cuenta}
                  <span className="sr-only"> {cuenta === 1 ? 'pedido pendiente' : 'pedidos pendientes'}</span>
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {sinConexion && (
            <p role="status" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-tinta px-3 text-sm font-semibold text-white">
              <WifiOff aria-hidden="true" className="size-4" />
              Sin conexión, reintentando
            </p>
          )}
          <BotonTema className="border border-linea bg-papel hover:border-control" />
          <button
            type="button"
            onClick={cambiarSonido}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-linea bg-papel px-4 text-sm font-semibold hover:border-control"
          >
            {sonido ? <Volume2 aria-hidden="true" className="size-5" /> : <VolumeX aria-hidden="true" className="size-5" />}
            {sonido ? 'Sonido sí' : 'Sonido no'}
          </button>
        </div>
      </header>

      {vista === 'barra' && (
        <div className="min-h-0 flex-1 overflow-y-auto print:hidden">
          <Tablero estacion="barra" incrustado />
        </div>
      )}
      <div className={`grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_26rem] print:hidden ${vista === 'barra' ? 'hidden!' : ''}`}>
        <main aria-labelledby="titulo-mesas" className="min-h-0 space-y-4 overflow-y-auto p-4">
          <h2 id="titulo-mesas" className="sr-only">Mesas</h2>
          <MesasAtencion sala={sala} ahora={ahora} elegida={elegida} alElegir={elegir} />
          {errorSesion && errorSesion.mesa !== elegida && <AvisoApp>Mesa {errorSesion.mesa}: {errorSesion.texto}</AvisoApp>}
          <PlanoSala sala={sala} elegida={elegida} ahora={ahora} alElegir={elegir} alAbrir={abrirMesa} abriendo={enSesion} />
        </main>

        <aside
          ref={ticket}
          aria-labelledby="titulo-ticket"
          className="flex min-h-[28rem] flex-col border-t border-linea bg-papel lg:min-h-0 lg:border-t-0 lg:border-l"
        >
          <div className="flex items-center justify-between gap-3 border-b border-linea px-4 py-3">
            <h2 id="titulo-ticket" className="text-lg font-bold">
              {elegida ? `Ticket · Mesa ${elegida}` : 'Ticket'}
            </h2>
            {estado && (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta-suave">
                <estado.Icono aria-hidden="true" className="size-4" />
                {estado.texto}
                {mesa.total_centimos > 0 && <span className="text-tinta tabular-nums">· {euros(mesa.total_centimos)}</span>}
              </span>
            )}
          </div>
          {elegida ? (
            <CuentaMesa
              key={elegida}
              mesa={elegida}
              restaurante={restaurante ?? ''}
              version={mesa?.total_centimos}
              leer={leerCuentaTpv}
              cobrar={cobrarTpv}
              alCobrar={() => cambiarMesa(elegida, (m) => ({
                ...m, estado: 'libre', total_centimos: 0, rondas: 0, desde: null, espera_minutos: null, sesion: null,
                llamadas: m.llamadas.filter((l) => l.tipo !== 'cuenta'),
              }))}
              arriba={
                <>
                  <SesionMesa
                    mesa={mesa}
                    ocupado={enSesion === elegida}
                    error={errorSesion?.mesa === elegida ? errorSesion.texto : null}
                    alAbrir={() => abrirMesa(elegida)}
                    alCerrar={() => cerrarMesa(elegida)}
                  />
                  <LlamadasMesa
                    llamadas={mesa?.llamadas ?? []}
                    ahora={ahora}
                    atender={atenderLlamadaTpv}
                    alAtendida={(id) => cambiarMesa(elegida, (m) => ({ ...m, llamadas: m.llamadas.filter((l) => l.id !== id) }))}
                  />
                </>
              }
            />
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center text-tinta-suave">
              <div className="space-y-3">
                <MousePointerClick aria-hidden="true" className="mx-auto size-10" />
                <p className="text-lg font-semibold text-tinta">Elige una mesa</p>
                <p>Toca una mesa del plano o una llamada para ver su cuenta y cobrarla.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
