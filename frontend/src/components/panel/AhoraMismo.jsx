import { AlarmClock, BellRing, Clock, MonitorSmartphone, Receipt, Users } from 'lucide-react'
import { Link } from 'react-router'
import { euros } from '../../formato.js'
import { nivelEspera } from '../cocina/tiempo.js'

const ESTADO_RONDA = { recibido: 'sin empezar', preparando: 'en preparación' }
const tarjeta = 'flex flex-col gap-1 rounded-lg border-2 p-4'
const ESPERA = {
  normal: 'border-rejilla bg-papel',
  ambar: 'border-revisar-borde bg-revisar',
  rojo: 'border-alergia bg-alergia-claro',
}

// F36: franja de arriba del panel. Caja de hoy, sala y la comanda que más espera; se refresca con la consulta del panel (3 s).
// Etapa 9: la sala y el cobro están en el TPV (`rid`: restaurante del dueño).
export default function AhoraMismo({ hoy, rid }) {
  if (!hoy) {
    return (
      <section aria-label="Ahora mismo">
        <div role="status" aria-label="Cargando ahora mismo" className="h-36 rounded-lg bg-linea motion-safe:animate-pulse" />
      </section>
    )
  }

  const cobros = hoy.cobros ?? { cobrado_centimos: 0, pendiente_centimos: 0, mesas_abiertas: 0 }
  const llamadas = hoy.ahora?.llamadas_pendientes ?? 0
  const retrasada = hoy.ahora?.retrasada ?? null
  const nivel = retrasada ? nivelEspera(retrasada.minutos) : 'normal'
  const mesas = cobros.mesas_abiertas

  return (
    <section aria-labelledby="titulo-ahora" className="space-y-3">
      <h2 id="titulo-ahora" className="titular text-titulo">Ahora mismo</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 *:min-w-0">
        <div aria-label="Caja de hoy" role="group" className={`${tarjeta} border-boli bg-boli-claro`}>
          <p className="flex items-center gap-2 font-semibold text-tinta-suave">
            <Receipt aria-hidden="true" className="size-5" />
            Caja de hoy <span className="text-sm font-normal">(con IVA)</span>
          </p>
          <p className="titular text-4xl leading-tight tabular-nums xl:text-5xl">
            {euros(cobros.cobrado_centimos)} <span className="text-xl font-semibold text-tinta-suave">cobrado</span>
          </p>
          <p className="mt-auto text-lg">
            <span className="font-bold tabular-nums">{euros(cobros.pendiente_centimos)}</span>{' '}
            <span className="text-tinta-suave">pendiente de cobro</span>
          </p>
        </div>

        <div aria-label="Sala" role="group" className={`${tarjeta} border-rejilla bg-papel`}>
          <p className="flex items-center gap-2 font-semibold text-tinta-suave">
            <Users aria-hidden="true" className="size-5" />
            Sala
          </p>
          <p className="titular text-4xl leading-tight tabular-nums xl:text-5xl">
            {mesas} <span className="text-xl font-semibold text-tinta-suave">{mesas === 1 ? 'mesa abierta' : 'mesas abiertas'}</span>
          </p>
          {llamadas > 0 ? (
            <p className="inline-flex items-center gap-2 self-start rounded-lg bg-tinta px-3 py-1.5 font-bold text-white">
              <BellRing aria-hidden="true" className="size-5 motion-safe:animate-bounce" />
              {llamadas === 1 ? '1 llamada sin atender' : `${llamadas} llamadas sin atender`}
            </p>
          ) : (
            <p className="text-tinta-suave">Ninguna mesa te llama.</p>
          )}
          <Link to={`/r/${rid}/tpv`} className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-boli underline underline-offset-2">
            <MonitorSmartphone aria-hidden="true" className="size-5" />
            Abrir TPV
          </Link>
        </div>

        <div aria-label="Comanda que más espera" role="group" className={`${tarjeta} ${ESPERA[nivel]} sm:col-span-2 xl:col-span-1`}>
          <p className="flex items-center gap-2 font-semibold text-tinta-suave">
            {nivel === 'normal' ? <Clock aria-hidden="true" className="size-5" /> : <AlarmClock aria-hidden="true" className="size-5" />}
            Comanda que más espera
          </p>
          {retrasada ? (
            <>
              <p className={`titular text-3xl leading-tight xl:text-4xl ${nivel === 'rojo' ? 'text-alergia' : ''}`}>
                Mesa {retrasada.mesa} · <span className="tabular-nums">{retrasada.minutos} min</span> esperando
              </p>
              <p className="mt-auto font-semibold">
                {ESTADO_RONDA[retrasada.estado] ? `En cocina, ${ESTADO_RONDA[retrasada.estado]}` : 'En cocina'}
                {nivel === 'rojo' && ' · va tarde'}
                {nivel === 'ambar' && ' · ojo, ya tarda'}
              </p>
            </>
          ) : (
            <p className="text-lg text-tinta-suave">Ninguna comanda esperando en cocina.</p>
          )}
        </div>
      </div>
    </section>
  )
}
