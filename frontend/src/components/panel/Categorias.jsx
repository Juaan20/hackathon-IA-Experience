import { useState } from 'react'
import { euros } from '../../formato.js'
import TablaDatos from './TablaDatos.jsx'
import { SERIES, TEXTO_SOBRE } from './graficos.js'

// Reparto de las ventas por categoría (dataviz: barra alta segmentada, como mucho 4 partes).
// Con más de 4 categorías, las menores se juntan en "Otras". Cada parte lleva su % si cabe; si no, va en la ventanita y en la tabla.
export default function Categorias({ categorias }) {
  const [elegida, setElegida] = useState(null)
  const total = categorias.reduce((t, c) => t + c.ventas_centimos, 0)
  if (total === 0) return null

  const partes = categorias.length <= 4 ? categorias : [
    ...categorias.slice(0, 3),
    { categoria_id: 'otras', nombre: 'Otras', ventas_centimos: categorias.slice(3).reduce((t, c) => t + c.ventas_centimos, 0) },
  ]
  const conCuota = partes.map((p, i) => ({ ...p, color: SERIES[i], texto: TEXTO_SOBRE[i], cuota: Math.round((p.ventas_centimos / total) * 100) }))
  const caja = elegida === null ? null : conCuota[elegida]

  return (
    <section aria-labelledby="titulo-categorias" className="rounded-lg bg-papel p-4 sm:p-6">
      <h2 id="titulo-categorias" className="titular text-titulo">Ventas por categoría</h2>
      <p className="text-tinta-suave">Últimos 28 días, sin IVA. Total: {euros(total)}.</p>
      <div className="relative mt-4">
        <div className="flex h-7 gap-0.5" role="list" aria-label="Reparto de las ventas por categoría">
          {conCuota.map((p, i) => (
            <div
              key={p.categoria_id} role="listitem" tabIndex={0}
              aria-label={`${p.nombre}: ${euros(p.ventas_centimos)}, el ${p.cuota} %`}
              onPointerEnter={() => setElegida(i)} onPointerLeave={() => setElegida(null)}
              onFocus={() => setElegida(i)} onBlur={() => setElegida(null)}
              className="flex min-w-0 items-center rounded px-2 text-sm font-bold"
              style={{ flexGrow: p.ventas_centimos, flexBasis: 0, background: p.color, color: p.texto, opacity: elegida === null || elegida === i ? 1 : 0.7 }}
            >
              {p.cuota >= 12 && <span aria-hidden="true" className="whitespace-nowrap">{p.cuota} %</span>}
            </div>
          ))}
        </div>
        {caja && (
          <div role="status" className="pointer-events-none absolute top-9 left-0 z-10 rounded-lg border-2 border-rejilla bg-papel p-3 shadow-md">
            <p className="font-bold tabular-nums">{euros(caja.ventas_centimos)} · {caja.cuota} %</p>
            <p className="text-sm text-tinta-suave">{caja.nombre}</p>
          </div>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1" aria-label="Leyenda">
        {conCuota.map((p) => (
          <li key={p.categoria_id} className="flex items-center gap-2">
            <span className="size-3 rounded-sm" style={{ background: p.color }} aria-hidden="true" />{p.nombre}
          </li>
        ))}
      </ul>
      <TablaDatos
        titulo="Ventas por categoría"
        columnas={['Categoría', 'Ventas', 'Parte']}
        filas={conCuota.map((p) => [p.nombre, euros(p.ventas_centimos), `${p.cuota} %`])}
      />
    </section>
  )
}
