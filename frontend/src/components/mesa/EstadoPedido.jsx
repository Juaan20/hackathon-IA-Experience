import { Check } from 'lucide-react'
import { botonPrincipal } from '../../estilos.js'
import { hora } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import { esCabeceraMenu } from './lineas.js'

const ETAPAS = ['recibido', 'preparando', 'listo', 'servido']

function Etapas({ estado }) {
  const { t } = useIdioma()
  const actual = ETAPAS.indexOf(estado)
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {ETAPAS.map((id, i) => (
        <li key={id} aria-current={i === actual ? 'step' : undefined} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden="true" className="text-tinta-suave">→</span>}
          <span
            className={
              i === actual
                ? `rounded-full px-4 py-1 text-lg font-bold ${id === 'listo' ? 'bg-exito text-white' : 'bg-sol text-tinta'}`
                : i < actual ? 'font-semibold' : 'text-tinta-suave'
            }
          >
            {t.etapas[id]}
          </span>
        </li>
      ))}
    </ol>
  )
}

// Una ronda de este móvil. Los platos de un menú del día van sangrados bajo su línea «Menú del día».
export default function EstadoPedido({ pedido, alergenos, alVolver }) {
  const { t, nombres, unir, tr } = useIdioma()
  const anulado = pedido.estado === 'anulado'
  const avisados = [...new Set(pedido.lineas.flatMap((l) => l.avisos.map((a) => a.alergeno)).filter(Boolean))]
  const delMenu = (l) => l.menu_dia && !esCabeceraMenu(l)
  return (
    <article className={`hoja px-4 pt-5 ${anulado ? 'entra' : ''}`}>
      <h2 className="font-bold">
        {t.tuRondaDeLas} <time dateTime={pedido.enviado_en} className="tabular-nums">{hora(pedido.enviado_en)}</time>
      </h2>
      <ul className="text-tinta-suave">
        {pedido.lineas.map((l) => (
          <li key={l.id} className={delMenu(l) ? 'pl-5' : ''}>
            {delMenu(l) ? tr(l.nombre) : `${l.cantidad} × ${l.menu_dia ? t.menuDia : tr(l.nombre)}`}
          </li>
        ))}
      </ul>
      <div role="status" className="mt-3 space-y-3">
        {anulado ? (
          <p className="titular text-titulo">{t.anulado}</p>
        ) : (
          <>
            <Etapas estado={pedido.estado} />
            {pedido.aviso_visto_en && (
              <p className="flex gap-2 text-lg font-bold">
                <Check className="size-6 shrink-0" aria-hidden="true" />
                {avisados.length > 0 ? t.avisoVistoDe(unir(nombres(avisados, alergenos))) : t.avisoVisto}
              </p>
            )}
          </>
        )}
      </div>
      {anulado && <button type="button" onClick={alVolver} className={`mt-4 ${botonPrincipal}`}>{t.volverCarta}</button>}
    </article>
  )
}
