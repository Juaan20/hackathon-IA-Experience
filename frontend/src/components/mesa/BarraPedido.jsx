import { botonPrincipal } from '../../estilos.js'
import { euros } from '../../formato.js'
import { useIdioma } from '../../idioma.js'

// Pedido en curso, fijo abajo. Los menús del día (F33) se ven con sus platos.
export default function BarraPedido({ lineas, menus = [], platos, precioMenu = 0, alRevisar }) {
  const { t, tr } = useIdioma()
  const nombre = (id) => tr(platos.find((p) => p.id === id)?.nombre ?? '')
  const unidades = lineas.reduce((suma, l) => suma + l.cantidad, 0)
  const total = lineas.reduce((suma, l) => suma + l.cantidad * (platos.find((p) => p.id === l.plato_id)?.precio_centimos ?? 0), 0)
    + menus.length * precioMenu
  const resumen = [unidades > 0 && t.platos(unidades), menus.length > 0 && t.menus(menus.length)].filter(Boolean).join(' · ')
  return (
    <div className="pedido-flotante relative z-20 mx-2 mb-2 rounded-3xl bg-papel/95 p-3 shadow-[0_-2px_0_rgb(31_63_191/0.08),0_18px_44px_-12px_rgb(22_33_61/0.55)] ring-1 ring-linea backdrop-blur-md md:mx-0 md:mb-0 md:ml-auto md:max-w-md">
      {menus.length > 0 && (
        <ul className="mb-2 space-y-0.5 text-sm leading-snug text-tinta-suave">
          {menus.map((m, i) => (
            <li key={i}>
              <span className="font-bold text-tinta">{t.menuDia}:</span>{' '}
              {[m.primero, m.segundo, m.postre].filter(Boolean).map((e) => nombre(e.plato_id)).join(', ')}
            </li>
          ))}
        </ul>
      )}
      <p className="mb-2 flex justify-between text-lg font-semibold tabular-nums">
        <span>{resumen}</span>
        <span key={total} className="pedido-total font-bold">{euros(total)}</span>
      </p>
      <button type="button" onClick={alRevisar} className={`pedido-boton shadow-[0_10px_24px_-10px_rgb(31_63_191/0.8)] transition-[background-color,box-shadow,scale] motion-safe:active:scale-[0.98] ${botonPrincipal}`}>{t.revisarPedido}</button>
    </div>
  )
}
