import { BellRing, DoorClosed, DoorOpen, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { euros, hora, mensajeDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'
import { minutosDesde } from '../cocina/tiempo.js'
import { ESTADOS_MESA, estadoDe, ICONO_LLAMADA, mesasDe, moviles, TEXTO_LLAMADA } from './estadosSala.js'

// Las llamadas van en carbón sobre el fondo claro: es lo que más tiene que destacar en el TPV.
const BANDA_LLAMADA = 'fondo-oscuro bg-cocina text-cocina-texto'

const resumenEstado = (m) => {
  const { texto } = ESTADOS_MESA[estadoDe(m)] ?? ESTADOS_MESA.libre
  if (m.estado === 'esperando' && m.espera_minutos != null) return `${texto} · ${m.espera_minutos} min`
  return texto
}

// Etapa 10: «Abierta · 2 móviles · desde las 13:05».
const resumenSesion = (sesion) => `Abierta · ${moviles(sesion.moviles)} · desde las ${hora(sesion.abierta_en)}`
const ABIERTA_POR = { tpv: 'desde el TPV', qr: 'al escanear el QR', dueno: 'desde la cuenta del jefe' }

const botonAbrir =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-sol px-3 font-bold text-tinta transition hover:bg-sol-fuerte active:translate-y-px disabled:opacity-60'

// Plano de la sala por zonas (F31). Tocar una mesa la elige: su cuenta sale en el ticket del TPV.
// Etapa 10: debajo de cada mesa libre y sin abrir, «Abrir mesa» (`alAbrir(n)`); `abriendo` es la que se está abriendo.
export function PlanoSala({ sala, elegida, ahora, alElegir, alAbrir, abriendo = null }) {
  const mesas = mesasDe(sala)
  return (
    <div className="space-y-4">
      <Leyenda mesas={mesas} />
      {!sala && (
        <div role="status" aria-label="Cargando la sala" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-32 rounded-lg bg-papel motion-safe:animate-pulse" />)}
        </div>
      )}
      {sala?.zonas.map((zona) => (
        <section key={zona.nombre} aria-label={zona.nombre} className="rounded-lg bg-papel p-3 sm:p-4">
          <h3 className="flex items-baseline gap-2 text-lg font-bold">
            {zona.nombre}
            <span className="text-sm font-semibold text-tinta-suave">{zona.mesas.length} {zona.mesas.length === 1 ? 'mesa' : 'mesas'}</span>
          </h3>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {zona.mesas.map((m) => (
              <li key={m.mesa} className="flex flex-col gap-1.5">
                <FichaMesa mesa={m} ahora={ahora} elegida={elegida === m.mesa} alElegir={() => alElegir(m.mesa)} />
                {alAbrir && estadoDe(m) === 'libre' && (
                  <button
                    type="button"
                    disabled={abriendo === m.mesa}
                    onClick={() => alAbrir(m.mesa)}
                    aria-label={`Abrir la mesa ${m.mesa}`}
                    className={botonAbrir}
                  >
                    <DoorOpen aria-hidden="true" className="size-4 shrink-0" />
                    {abriendo === m.mesa ? 'Abriendo…' : 'Abrir mesa'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function FichaMesa({ mesa: m, ahora, elegida, alElegir }) {
  const estado = ESTADOS_MESA[estadoDe(m)] ?? ESTADOS_MESA.libre
  const { Icono } = estado
  const tarde = m.estado === 'esperando' && m.espera_minutos >= 20
  const llamadas = m.llamadas.map((l) => TEXTO_LLAMADA[l.tipo] ?? l.tipo)
  const nombre = [
    `Mesa ${m.mesa}`,
    estadoDe(m) === 'abierta' ? null : resumenEstado(m) + (tarde ? ', va tarde' : ''),
    m.total_centimos > 0 ? euros(m.total_centimos) : null,
    m.sesion ? resumenSesion(m.sesion) : null,
    ...llamadas,
  ].filter(Boolean).join('. ')

  return (
    <button
      type="button"
      onClick={alElegir}
      aria-label={nombre}
      aria-pressed={elegida}
      className={`relative flex min-h-32 w-full flex-col overflow-hidden rounded-lg text-left transition hover:-translate-y-0.5 hover:brightness-[0.97] active:translate-y-px ${
        tarde ? estado.ficha.replace('border-2', 'border-4') : estado.ficha
      } ${elegida ? 'ring-3 ring-tinta ring-offset-2 ring-offset-papel' : ''}`}
    >
      {m.llamadas.length > 0 && (
        <span className={`flex flex-col gap-0.5 px-3 py-1.5 text-sm font-bold ${BANDA_LLAMADA}`}>
          {m.llamadas.map((l) => {
            const IconoLlamada = ICONO_LLAMADA[l.tipo] ?? BellRing
            return (
              <span key={l.id} className="flex items-center gap-1.5">
                <IconoLlamada aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-bounce" />
                {TEXTO_LLAMADA[l.tipo] ?? l.tipo}
                <span className="ml-auto font-semibold tabular-nums">{minutosDesde(l.creada_en, ahora)} min</span>
              </span>
            )
          })}
        </span>
      )}
      <span className="flex flex-1 flex-col p-3">
        <span className="flex items-start justify-between gap-2">
          <span className="titular text-3xl leading-none">{m.mesa}</span>
          {m.sesion && (
            <span aria-hidden="true" className="inline-flex items-center gap-1 rounded-full border border-current/40 px-2 py-0.5 text-sm font-bold tabular-nums">
              <Smartphone className="size-3.5" />
              {m.sesion.moviles}
            </span>
          )}
        </span>
        <span className="mt-2 flex items-center gap-1.5 text-sm font-semibold">
          <Icono aria-hidden="true" className="size-4 shrink-0" />
          {estado.texto}
        </span>
        <span className="mt-auto flex items-end justify-between gap-2 pt-1 tabular-nums">
          {m.estado === 'esperando' && m.espera_minutos != null ? (
            <span className={`font-bold ${tarde ? 'underline decoration-2 underline-offset-2' : ''}`}>
              {m.espera_minutos} min{tarde && ' · tarde'}
            </span>
          ) : <span />}
          {m.total_centimos > 0 && <span className="font-bold">{euros(m.total_centimos)}</span>}
        </span>
      </span>
    </button>
  )
}

function Leyenda({ mesas }) {
  const llamadas = mesas.reduce((suma, m) => suma + m.llamadas.length, 0)
  return (
    <ul aria-label="Leyenda de la sala" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-tinta-suave">
      {Object.entries(ESTADOS_MESA).map(([clave, { texto, Icono, muestra }]) => (
        <li key={clave} className="flex items-center gap-2">
          <span aria-hidden="true" className={`grid size-6 place-items-center rounded-md ${muestra}`}>
            <Icono className="size-3.5" />
          </span>
          {texto}
          {mesas.length > 0 && <span className="font-bold text-tinta tabular-nums">{mesas.filter((m) => estadoDe(m) === clave).length}</span>}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={`grid size-6 place-items-center rounded-md ${BANDA_LLAMADA}`}>
          <BellRing className="size-3.5" />
        </span>
        Te llama
        {mesas.length > 0 && <span className="font-bold text-tinta tabular-nums">{llamadas}</span>}
      </li>
    </ul>
  )
}

// «Mesas que necesitan atención», como en Bloop: las llamadas de los clientes, la más antigua primero.
export function MesasAtencion({ sala, ahora, elegida, alElegir }) {
  const antigua = (m) => Math.min(...m.llamadas.map((l) => new Date(l.creada_en).getTime()))
  const conLlamada = mesasDe(sala).filter((m) => m.llamadas.length > 0).sort((a, b) => antigua(a) - antigua(b))
  return (
    <section aria-labelledby="titulo-atencion" className="rounded-lg bg-papel p-3 sm:p-4">
      <h2 id="titulo-atencion" className="flex items-center gap-2 font-bold">
        <BellRing aria-hidden="true" className={`size-5 ${conLlamada.length ? 'text-boli motion-safe:animate-bounce' : 'text-tinta-suave'}`} />
        Mesas que necesitan atención
        {conLlamada.length > 0 && <span className="rounded-full bg-boli px-2 text-sm text-white tabular-nums">{conLlamada.length}</span>}
      </h2>
      {!sala ? (
        <div className="mt-3 h-12 rounded-lg bg-linea motion-safe:animate-pulse" />
      ) : conLlamada.length === 0 ? (
        <p className="mt-2 text-tinta-suave">Ninguna mesa te llama. Las llamadas de los clientes aparecen aquí y suena un aviso.</p>
      ) : (
        <ul aria-live="polite" className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:flex-wrap">
          {conLlamada.map((m) => (
            <li key={m.mesa} className="shrink-0">
              <button
                type="button"
                onClick={() => alElegir(m.mesa)}
                aria-pressed={elegida === m.mesa}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-left font-semibold transition hover:bg-black ${BANDA_LLAMADA} ${
                  elegida === m.mesa ? 'ring-3 ring-boli ring-offset-2 ring-offset-papel' : ''
                }`}
              >
                <span className="titular text-2xl leading-none">Mesa {m.mesa}</span>
                <span className="flex flex-col text-sm leading-tight">
                  {m.llamadas.map((l) => (
                    <span key={l.id}>
                      {TEXTO_LLAMADA[l.tipo] ?? l.tipo} <span className="font-normal tabular-nums">· {minutosDesde(l.creada_en, ahora)} min</span>
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// Llamadas de la mesa elegida, con «Atendida» para cada una. `atender(id)` llama a la API (TPV o jefe).
export function LlamadasMesa({ llamadas, ahora, atender, alAtendida }) {
  const [ocupada, setOcupada] = useState(null)
  const [error, setError] = useState(null)
  if (llamadas.length === 0) return null

  async function marcar(id) {
    setOcupada(id)
    setError(null)
    try {
      await atender(id)
      alAtendida(id)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido marcar como atendida. Inténtalo de nuevo.'))
    } finally {
      setOcupada(null)
    }
  }

  return (
    <div className={`space-y-2 rounded-lg p-3 ${BANDA_LLAMADA}`}>
      <h3 className="flex items-center gap-2 font-bold">
        <BellRing aria-hidden="true" className="size-5 shrink-0" />
        La mesa te llama
      </h3>
      <ul className="space-y-2">
        {llamadas.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <span className="font-bold">{TEXTO_LLAMADA[l.tipo] ?? l.tipo}</span>{' '}
              <span className="tabular-nums">· hace {minutosDesde(l.creada_en, ahora)} min</span>
            </span>
            <button
              type="button"
              disabled={ocupada === l.id}
              onClick={() => marcar(l.id)}
              aria-label={`Marcar como atendida: ${TEXTO_LLAMADA[l.tipo] ?? l.tipo}`}
              className="min-h-11 rounded-full bg-sol px-5 font-bold text-tinta hover:bg-sol-fuerte disabled:opacity-60"
            >
              Atendida
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="font-semibold">{error}</p>}
    </div>
  )
}

// Etapa 10 (plan 18): sesión de la mesa elegida, en el ticket del TPV. Sin sesión, los clientes no pueden pedir con el QR:
// «Abrir mesa». Con sesión, cuántos móviles se han unido y desde cuándo, y «Cerrar mesa» si no queda nada por cobrar.
export function SesionMesa({ mesa: m, ocupado, error, alAbrir, alCerrar }) {
  if (!m) return null
  const pendiente = m.total_centimos > 0
  return (
    <section aria-label="Sesión de la mesa" className="space-y-3 rounded-lg bg-papel p-3">
      {m.sesion ? (
        <>
          <p className="flex items-start gap-2">
            <DoorOpen aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-boli" />
            <span>
              <span className="block font-bold tabular-nums">{resumenSesion(m.sesion)}</span>
              <span className="block text-sm text-tinta-suave">
                Abierta {ABIERTA_POR[m.sesion.abierta_por] ?? ''}. Los clientes pueden pedir con el QR.
              </span>
            </span>
          </p>
          {pendiente ? (
            <p className="text-sm text-tinta-suave">Al cobrar la cuenta, la mesa se cierra sola.</p>
          ) : (
            <button
              type="button"
              disabled={ocupado}
              onClick={alCerrar}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-control px-3 font-bold transition hover:border-tinta hover:bg-barra active:translate-y-px disabled:opacity-60"
            >
              <DoorClosed aria-hidden="true" className="size-4 shrink-0" />
              {ocupado ? 'Cerrando…' : 'Cerrar mesa'}
            </button>
          )}
        </>
      ) : (
        <>
          <p className="flex items-start gap-2">
            <DoorClosed aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-tinta-suave" />
            <span>
              <span className="block font-bold">Mesa cerrada</span>
              <span className="block text-sm text-tinta-suave">Los clientes no pueden pedir con el QR hasta que la abras.</span>
            </span>
          </p>
          <button type="button" disabled={ocupado} onClick={alAbrir} className={botonAbrir}>
            <DoorOpen aria-hidden="true" className="size-4 shrink-0" />
            {ocupado ? 'Abriendo…' : 'Abrir mesa'}
          </button>
        </>
      )}
      {error && <AvisoApp>{error}</AvisoApp>}
    </section>
  )
}
