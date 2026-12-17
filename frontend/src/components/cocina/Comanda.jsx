import { useState } from 'react'
import { AlarmClock, Check, Clock, GlassWater, TriangleAlert } from 'lucide-react'
import { hora, mensajeDe, nombresDe } from '../../formato.js'
import AlergenoIcono from '../AlergenoIcono.jsx'
import AvisoApp from '../AvisoApp.jsx'
import LineaRevisar from '../LineaRevisar.jsx'
import NotaResaltada from '../NotaResaltada.jsx'
import { ESTACIONES } from './estaciones.js'
import { minutosDesde, nivelEspera } from './tiempo.js'

// Palabras comparables: minúsculas, sin tildes y sin signos, para saber si la nota dice lo mismo que las modificaciones.
const palabras = (texto) => (String(texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])

// La nota literal se oculta si solo repite las modificaciones ya extraídas («sin cebolla» → «sin cebolla»).
function notaRepetida({ nota, modificaciones }) {
  if (!nota || !modificaciones?.length) return false
  const deNota = palabras(nota)
  const deMods = modificaciones.flatMap((m) => palabras(m))
  return deNota.length > 0 && deNota.length === deMods.length && deNota.every((p, i) => p === deMods[i])
}

const base = 'min-h-14 w-full rounded-full px-3 text-xl transition-[background-color,scale] motion-safe:active:scale-[0.97]'
const boton = `${base} bg-sol font-bold text-tinta hover:bg-sol-fuerte disabled:bg-cocina-ficha disabled:text-cocina-suave`
const botonRojo = `${base} bg-white font-bold text-alergia`
const botonRojoSecundario = `${base} border-2 border-white font-bold text-white`
const botonRojoDesactivado = `${base} border-2 border-dashed border-white font-semibold text-white`

export default function Comanda({ pedido, alergenos, alCambiar, estacion = 'cocina', ahora }) {
  const conf = ESTACIONES[estacion]
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const estado = pedido[conf.campo]
  const roja = pedido.requiere_aviso
  const sinVer = roja && !pedido.aviso_visto_en
  const [siguiente, textoSiguiente] = conf.siguiente[estado] ?? [null, '']

  // La API ya filtra las líneas de cada estación; las respuestas de los botones pueden traerlas todas.
  const lineas = pedido.lineas.filter((l) => (l.destino ?? estacion) === estacion)

  // En una comanda roja, un alérgeno con aviso sí está en la ficha: aquí solo se listan los demás.
  const avisados = [...new Set(lineas.flatMap((l) => l.avisos.map((a) => a.alergeno)))]
  const sinChoque = pedido.alergenos_activos.filter((c) => !avisados.includes(c))
  const nombresAvisados = nombresDe(avisados, alergenos)

  async function hacer(llamada) {
    setOcupado(true)
    setError(null)
    try {
      alCambiar(await llamada())
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido guardar. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  const minutos = minutosDesde(pedido.enviado_en, ahora)
  const nivel = nivelEspera(minutos)

  // `entra` solo en la primera columna: al cambiar de columna la comanda se monta otra vez y no debe repetirlo.
  const entra = estado === 'recibido' ? 'entra' : ''
  const papel = roja
    ? `bg-alergia text-white ${nivel === 'rojo' ? 'ring-4 ring-white' : ''}`
    : `bg-cocina-ficha ${nivel === 'rojo' ? 'border-4 border-alergia' : 'border-2 border-cocina-borde'}`
  return (
    <article aria-label={`Mesa ${pedido.mesa}`} className={`rounded-b-2xl p-4 ${papel} ${entra}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="titular text-3xl">Mesa {pedido.mesa}</h3>
        <p className="flex items-center gap-2">
          <time dateTime={pedido.enviado_en} className={`text-lg tabular-nums ${roja ? '' : 'text-cocina-suave'}`}>{hora(pedido.enviado_en)}</time>
          <Cronometro minutos={minutos} nivel={nivel} roja={roja} />
        </p>
      </div>

      {roja && (
        <div className="mt-2 flex gap-2 text-xl font-bold">
          <TriangleAlert className="size-7 shrink-0" aria-hidden="true" />
          <div className="min-w-0 space-y-2">
            <p>Aviso de alergia</p>
            {avisados.length > 0 && (
              <ul aria-label="Alérgenos del aviso" className="flex flex-wrap gap-2">
                {avisados.map((codigo, i) => (
                  <li key={codigo} className="flex items-center gap-2 rounded-lg bg-white/15 py-1 pr-3 pl-1">
                    <AlergenoIcono codigo={codigo} nombre={nombresAvisados[i]} tamano="lg" decorativo className="ring-2 ring-white" />
                    <span>{nombresAvisados[i]}</span>
                  </li>
                ))}
              </ul>
            )}
            {lineas.flatMap((l) => l.avisos.map((a) => (
              <p key={`${l.id}-${a.mensaje}`}>{lineas.length > 1 && `${l.nombre}. `}{a.mensaje}</p>
            )))}
            {avisados.length === 0 && <p className="font-semibold">El aviso está en lo que se prepara en {conf.otra}.</p>}
          </div>
        </div>
      )}

      <ul className="mt-3 space-y-4">
        {lineas.map((linea) => (
          <li key={linea.id} className="space-y-2">
            <div>
              <p className="text-2xl font-bold">
                {linea.cantidad} × {linea.nombre}
                {linea.menu_dia && (
                  <span className={`ml-2 inline-block rounded-md border-2 px-1.5 align-middle text-base font-semibold ${roja ? 'border-white' : 'border-cocina-borde text-cocina-suave'}`}>
                    Menú
                  </span>
                )}
              </p>
              {linea.modificaciones.map((m) => <p key={m} className="text-xl wrap-anywhere">{m}</p>)}
            </div>
            {linea.nota && !notaRepetida(linea) && (
              <p className="rounded-md bg-papel p-3 font-boli text-nota whitespace-pre-wrap text-boligrafo wrap-anywhere">
                <NotaResaltada nota={linea.nota} detecciones={linea.detecciones} />
              </p>
            )}
            {linea.revisar && <div className="text-lg"><LineaRevisar linea={linea} alergenos={alergenos} /></div>}
          </li>
        ))}
      </ul>

      {estacion === 'cocina' && pedido.otras_lineas > 0 && (
        <p className={`mt-3 inline-flex items-center gap-2 rounded-md border-2 border-dashed px-2 py-1 text-lg font-semibold ${roja ? 'border-white' : 'border-cocina-borde text-cocina-suave'}`}>
          <GlassWater aria-hidden="true" className="size-5" />+ {pedido.otras_lineas} en barra
        </p>
      )}

      {sinChoque.length > 0 && (
        <p className="mt-3 text-xl">
          Alergias declaradas: {nombresDe(sinChoque, alergenos).join(', ')}. La ficha no las indica en estos platos
        </p>
      )}

      <div className="mt-4 space-y-3 text-lg">
        {sinVer && (
          <button type="button" disabled={ocupado} onClick={() => hacer(() => conf.verAviso(pedido.codigo))} className={botonRojo}>
            Aviso visto
          </button>
        )}
        {/* Mismo alto que el botón al que sustituye: un doble toque no cae en el botón de debajo. */}
        {roja && !sinVer && (
          <p className="flex min-h-14 items-center gap-2 text-xl font-bold">
            <Check className="size-7 shrink-0" aria-hidden="true" />
            Aviso visto a las {hora(pedido.aviso_visto_en)}
          </p>
        )}
        {siguiente && (
          <div>
            <button
              type="button"
              disabled={ocupado || sinVer}
              aria-describedby={sinVer ? `motivo-${estacion}-${pedido.codigo}` : undefined}
              onClick={() => hacer(() => conf.cambiar(pedido.codigo, siguiente))}
              className={sinVer ? botonRojoDesactivado : roja ? botonRojo : boton}
            >
              {textoSiguiente}
            </button>
            {sinVer && <p id={`motivo-${estacion}-${pedido.codigo}`} className="mt-1">Marca antes el aviso como visto</p>}
          </div>
        )}
        {conf.puedeAnular && roja && !sinVer && estado !== 'listo' && (
          <button type="button" disabled={ocupado} onClick={() => hacer(() => conf.cambiar(pedido.codigo, 'anulado'))} className={botonRojoSecundario}>
            Pedir otro plato
          </button>
        )}
        {error && <AvisoApp>{error}</AvisoApp>}
      </div>
    </article>
  )
}

// Minutos desde que llegó la comanda. El color nunca va solo: lleva icono y, desde 20, la palabra «tarde».
function Cronometro({ minutos, nivel, roja }) {
  const estilos = {
    normal: roja ? 'text-white' : 'text-cocina-suave',
    ambar: 'bg-revisar text-tinta',
    rojo: roja ? 'bg-white text-alergia' : 'bg-alergia text-white',
  }
  const Icono = nivel === 'normal' ? Clock : AlarmClock
  return (
    <span
      aria-label={`${minutos} min esperando${nivel === 'rojo' ? ', va tarde' : ''}`}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xl font-bold tabular-nums ${estilos[nivel]}`}
    >
      <Icono aria-hidden="true" className="size-5" />
      {minutos} min{nivel === 'rojo' && ' · tarde'}
    </span>
  )
}
