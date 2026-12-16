import { euros } from '../../formato.js'
import { diaDeLaSemana } from './graficos.js'

// Tarjetas de cifras de hoy (dataviz: stat tiles). La de ventas es la cifra principal del panel.
// Con `tendencia`, cada una lleva su minigráfica de 14 días y la cifra del mismo día de la semana pasada.
const ticket = (d) => (d.pedidos > 0 ? Math.round(d.ventas_centimos / d.pedidos) : null)
const CIFRAS = [
  { nombre: 'Ventas sin IVA', valor: (d) => d.ventas_centimos, texto: euros, principal: true },
  { nombre: 'Pedidos', valor: (d) => d.pedidos, texto: String },
  { nombre: 'Margen', valor: (d) => d.margen_centimos, texto: euros },
  { nombre: 'Ticket medio', valor: ticket, texto: (v) => (v === null ? '—' : euros(v)) },
]

export default function Cifras({ hoy, tendencia }) {
  const dias = tendencia?.dias ?? []
  const pasado = dias.length >= 8 ? dias.at(-8) : null

  return (
    <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {CIFRAS.map(({ nombre, valor, texto, principal }) => (
        <div key={nombre} className={`flex flex-col rounded-lg border-2 border-rejilla p-4 ${principal ? 'bg-boli-claro sm:col-span-2 xl:col-span-1' : ''}`}>
          <dt className="font-semibold text-tinta-suave">{nombre}</dt>
          <dd className={`titular leading-tight ${principal ? 'text-5xl' : 'text-4xl'}`}>{texto(valor(hoy))}</dd>
          {nombre === 'Margen' && hoy.ventas_centimos > 0 && (
            <dd className="text-tinta-suave">{Math.round((hoy.margen_centimos / hoy.ventas_centimos) * 100)} % de las ventas</dd>
          )}
          {pasado && (
            <dd className="mt-auto flex items-end justify-between gap-3 pt-3">
              <span className="text-sm text-tinta-suave">
                El {diaDeLaSemana(pasado.fecha)} pasado<br />
                <span className="font-semibold text-tinta">{texto(valor(pasado))}</span>
              </span>
              <Minigrafica valores={dias.slice(-14).map(valor)} />
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}

// 14 días en gris y hoy marcado en el azul de la app. Es decorativa: las cifras están escritas al lado y en la tabla de la gráfica.
function Minigrafica({ valores }) {
  const [ancho, alto, margen] = [112, 36, 5]
  const numeros = valores.map((v) => v ?? 0)
  const tope = Math.max(1, ...numeros)
  const x = (i) => margen + (i * (ancho - 2 * margen)) / Math.max(1, numeros.length - 1)
  const y = (v) => alto - margen - (v / tope) * (alto - 2 * margen)
  const puntos = numeros.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const ultimo = numeros.length - 1

  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} aria-hidden="true" className="shrink-0 overflow-visible">
      <polyline points={puntos} fill="none" stroke="var(--color-control)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(ultimo)} cy={y(numeros[ultimo])} r="4" fill="var(--color-serie-1)" stroke="var(--color-papel)" strokeWidth="2" />
    </svg>
  )
}
