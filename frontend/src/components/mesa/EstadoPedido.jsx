import { Check } from 'lucide-react'
import { botonPrincipal } from '../../estilos.js'
import { hora, nombresDe, unirConY } from '../../formato.js'

const ETAPAS = [['recibido', 'Recibido'], ['preparando', 'En preparación'], ['listo', 'Listo'], ['servido', 'Servido']]

function Etapas({ estado }) {
  const actual = ETAPAS.findIndex(([id]) => id === estado)
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {ETAPAS.map(([id, nombre], i) => (
        <li key={id} aria-current={i === actual ? 'step' : undefined} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden="true" className="text-tinta-suave">→</span>}
          <span
            className={
              i === actual
                ? `rounded-md px-2.5 py-1 text-lg font-bold text-white ${id === 'listo' ? 'bg-exito' : 'bg-boli'}`
                : i < actual ? 'font-semibold' : 'text-tinta-suave'
            }
          >
            {nombre}
          </span>
        </li>
      ))}
    </ol>
  )
}

// Una ronda de este móvil.
export default function EstadoPedido({ pedido, alergenos, alVolver }) {
  const anulado = pedido.estado === 'anulado'
  const avisados = [...new Set(pedido.lineas.flatMap((l) => l.avisos.map((a) => a.alergeno)).filter(Boolean))]
  return (
    <article className={`hoja px-4 pt-5 ${anulado ? 'entra' : ''}`}>
      <h2 className="font-bold">
        Tu ronda de las <time dateTime={pedido.enviado_en} className="tabular-nums">{hora(pedido.enviado_en)}</time>
      </h2>
      <ul className="text-tinta-suave">
        {pedido.lineas.map((l) => <li key={l.id}>{l.cantidad} × {l.nombre}</li>)}
      </ul>
      <div role="status" className="mt-3 space-y-3">
        {anulado ? (
          <p className="titular text-titulo">Cocina te pide que elijas otro plato. Esta ronda no se preparará.</p>
        ) : (
          <>
            <Etapas estado={pedido.estado} />
            {pedido.aviso_visto_en && (
              <p className="flex gap-2 text-lg font-bold">
                <Check className="size-6 shrink-0" aria-hidden="true" />
                Cocina ha visto tu aviso{avisados.length > 0 && ` de ${unirConY(nombresDe(avisados, alergenos))}`}
              </p>
            )}
          </>
        )}
      </div>
      {anulado && <button type="button" onClick={alVolver} className={`mt-4 ${botonPrincipal}`}>Volver a la carta</button>}
    </article>
  )
}
