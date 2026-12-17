import { useEffect, useRef, useState } from 'react'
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
    <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr]">
      {CIFRAS.map(({ nombre, valor, texto, principal }) => (
        <div key={nombre} className={`cifra flex flex-col rounded-lg border-2 border-rejilla p-4 ${principal ? 'cifra-principal sm:col-span-2 xl:col-span-1' : ''}`}>
          <dt className="font-semibold text-tinta-suave">{nombre}</dt>
          <dd className={`titular mt-1 leading-none whitespace-nowrap tabular-nums ${principal ? 'text-[clamp(2.25rem,3.6vw,3rem)]' : 'text-[clamp(1.75rem,2.6vw,2.1rem)]'}`}>
            <Contador valor={valor(hoy)} texto={texto} />
          </dd>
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

// 14 días en gris y hoy marcado en color. Es decorativa: las cifras están escritas al lado y en la tabla de la gráfica.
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

// Etapa 10: la cifra sube desde la anterior (o desde 0 al entrar). Sin movimiento permitido, se ve la cifra tal cual.
const sinMovimiento = () => typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Contador({ valor, texto }) {
  const numerico = typeof valor === 'number'
  const [visto, setVisto] = useState(() => (numerico && !sinMovimiento() ? 0 : valor))
  const anterior = useRef(numerico && !sinMovimiento() ? 0 : valor)

  useEffect(() => {
    const desde = anterior.current
    anterior.current = valor
    if (!numerico || typeof desde !== 'number' || desde === valor || sinMovimiento()) {
      setVisto(valor)
      return undefined
    }
    let marco
    const inicio = performance.now()
    const paso = (ahora) => {
      const avance = Math.min(1, (ahora - inicio) / 900)
      const suave = 1 - (1 - avance) ** 3
      setVisto(avance === 1 ? valor : Math.round(desde + (valor - desde) * suave))
      if (avance < 1) marco = requestAnimationFrame(paso)
    }
    marco = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(marco)
  }, [valor, numerico])

  return texto(visto)
}
