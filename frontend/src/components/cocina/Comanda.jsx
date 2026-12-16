import { useState } from 'react'
import { Check, TriangleAlert } from 'lucide-react'
import { cambiarEstado, marcarAvisoVisto } from '../../api.js'
import { hora, mensajeDe, nombresDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'
import LineaRevisar from '../LineaRevisar.jsx'
import NotaResaltada from '../NotaResaltada.jsx'

const base = 'min-h-14 w-full rounded-lg px-3 text-xl active:translate-y-px'
const boton = `${base} bg-cocina-texto font-bold text-tinta hover:bg-white disabled:bg-cocina-ficha disabled:text-cocina-suave`
const botonRojo = `${base} bg-white font-bold text-alergia`
const botonRojoSecundario = `${base} border-2 border-white font-bold text-white`
const botonRojoDesactivado = `${base} border-2 border-dashed border-white font-semibold text-white`

const SIGUIENTE = {
  recibido: ['preparando', 'Empezar a preparar'],
  preparando: ['listo', 'Listo'],
  listo: ['servido', 'Servido'],
}

export default function Comanda({ pedido, alergenos, alCambiar }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const roja = pedido.requiere_aviso
  const sinVer = roja && !pedido.aviso_visto_en
  const [siguiente, textoSiguiente] = SIGUIENTE[pedido.estado]

  // En una comanda roja, un alérgeno con aviso sí está en la ficha: aquí solo se listan los demás.
  const avisados = pedido.lineas.flatMap((l) => l.avisos.map((a) => a.alergeno))
  const sinChoque = pedido.alergenos_activos.filter((c) => !avisados.includes(c))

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

  // `entra` solo en Recibido: al cambiar de columna la comanda se monta otra vez y no debe repetirlo.
  const entra = pedido.estado === 'recibido' ? 'entra' : ''
  const papel = roja ? 'bg-alergia text-white' : 'border-2 border-cocina-borde bg-cocina-ficha'
  return (
    <article className={`rounded-lg p-4 ${papel} ${entra}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="titular text-4xl">Mesa {pedido.mesa}</h3>
        <time dateTime={pedido.enviado_en} className={`text-xl tabular-nums ${roja ? '' : 'text-cocina-suave'}`}>{hora(pedido.enviado_en)}</time>
      </div>

      {roja && (
        <div className="mt-2 flex gap-2 text-xl font-bold">
          <TriangleAlert className="size-7 shrink-0" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p>Aviso de alergia</p>
            {pedido.lineas.flatMap((l) => l.avisos.map((a) => (
              <p key={`${l.id}-${a.mensaje}`}>{pedido.lineas.length > 1 && `${l.nombre}. `}{a.mensaje}</p>
            )))}
          </div>
        </div>
      )}

      <ul className="mt-3 space-y-4">
        {pedido.lineas.map((linea) => (
          <li key={linea.id} className="space-y-2">
            <div>
              <p className="text-2xl font-bold">{linea.cantidad} × {linea.nombre}</p>
              {linea.modificaciones.map((m) => <p key={m} className="text-xl wrap-anywhere">{m}</p>)}
            </div>
            {linea.nota && (
              <p className="rounded-md bg-papel p-3 font-boli text-nota whitespace-pre-wrap text-boli wrap-anywhere">
                <NotaResaltada nota={linea.nota} detecciones={linea.detecciones} />
              </p>
            )}
            {linea.revisar && <div className="text-lg"><LineaRevisar linea={linea} alergenos={alergenos} /></div>}
          </li>
        ))}
      </ul>

      {sinChoque.length > 0 && (
        <p className="mt-3 text-xl">
          Alergias declaradas: {nombresDe(sinChoque, alergenos).join(', ')}. La ficha no las indica en estos platos
        </p>
      )}

      <div className="mt-4 space-y-3 text-lg">
        {sinVer && (
          <button type="button" disabled={ocupado} onClick={() => hacer(() => marcarAvisoVisto(pedido.codigo))} className={botonRojo}>
            Aviso visto
          </button>
        )}
        {/* Mismo alto que el botón al que sustituye: un doble toque no cae en "Empezar a preparar". */}
        {roja && !sinVer && (
          <p className="flex min-h-14 items-center gap-2 text-xl font-bold">
            <Check className="size-7 shrink-0" aria-hidden="true" />
            Aviso visto a las {hora(pedido.aviso_visto_en)}
          </p>
        )}
        <div>
          <button
            type="button"
            disabled={ocupado || sinVer}
            aria-describedby={sinVer ? `motivo-${pedido.codigo}` : undefined}
            onClick={() => hacer(() => cambiarEstado(pedido.codigo, siguiente))}
            className={sinVer ? botonRojoDesactivado : roja ? botonRojo : boton}
          >
            {textoSiguiente}
          </button>
          {sinVer && <p id={`motivo-${pedido.codigo}`} className="mt-1">Marca antes el aviso como visto</p>}
        </div>
        {roja && !sinVer && pedido.estado !== 'listo' && (
          <button type="button" disabled={ocupado} onClick={() => hacer(() => cambiarEstado(pedido.codigo, 'anulado'))} className={botonRojoSecundario}>
            Pedir otro plato
          </button>
        )}
        {error && <AvisoApp>{error}</AvisoApp>}
      </div>
    </article>
  )
}
