import { botonPrincipal } from '../../estilos.js'
import { euros } from '../../formato.js'

export default function BarraPedido({ lineas, platos, alRevisar }) {
  const unidades = lineas.reduce((suma, l) => suma + l.cantidad, 0)
  const total = lineas.reduce((suma, l) => suma + l.cantidad * platos.find((p) => p.id === l.plato_id).precio_centimos, 0)
  return (
    <div className="sticky bottom-0 z-10 border-t-2 border-linea bg-papel p-3">
      <p className="mb-2 flex justify-between text-lg font-semibold tabular-nums">
        <span>{unidades} {unidades === 1 ? 'plato' : 'platos'}</span>
        <span>{euros(total)}</span>
      </p>
      <button type="button" onClick={alRevisar} className={botonPrincipal}>Revisar pedido</button>
    </div>
  )
}
