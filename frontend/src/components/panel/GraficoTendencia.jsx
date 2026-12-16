import { useState } from 'react'
import { euros } from '../../formato.js'
import TablaDatos from './TablaDatos.jsx'
import { diaDeLaSemana, eurosEje, fechaCorta, marcas, SERIES, useAncho } from './graficos.js'

// Ventas y margen de los 28 días (dataviz: líneas en un solo eje, los dos en euros).
// La línea vertical busca el día más cercano al puntero; con el teclado, flechas izquierda y derecha.
const LINEAS = [
  { nombre: 'Ventas', campo: 'ventas_centimos', color: SERIES[0] },
  { nombre: 'Margen', campo: 'margen_centimos', color: SERIES[1] },
]
const [ALTO, ARRIBA, ABAJO, IZQUIERDA] = [260, 12, 28, 64]

export default function GraficoTendencia({ dias }) {
  const [ref, ancho] = useAncho()
  const [elegido, setElegido] = useState(null)
  const plotAlto = ALTO - ARRIBA - ABAJO
  const ejeY = marcas(Math.max(...dias.map((d) => d.ventas_centimos)))
  const tope = ejeY.at(-1)
  const y = (v) => ARRIBA + plotAlto - (v / tope) * plotAlto
  const ultimo = dias.length - 1
  // Nombres al final de cada línea solo si no se pisan; si no, quedan la leyenda y la ventanita.
  const finales = LINEAS.map((l) => y(dias[ultimo][l.campo]))
  const nombresAlFinal = Math.abs(finales[0] - finales[1]) >= 16
  const plotAncho = Math.max(120, ancho - IZQUIERDA - (nombresAlFinal ? 72 : 20))
  const x = (i) => IZQUIERDA + (i * plotAncho) / ultimo
  const camino = (campo) => dias.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[campo])}`).join('')

  function mover(evento) {
    const caja = evento.currentTarget.getBoundingClientRect()
    const i = Math.round(((evento.clientX - caja.left - IZQUIERDA) / plotAncho) * ultimo)
    setElegido(Math.min(ultimo, Math.max(0, i)))
  }
  function teclas(evento) {
    const paso = { ArrowLeft: -1, ArrowRight: 1, Home: -ultimo, End: ultimo }[evento.key]
    if (paso === undefined) return
    evento.preventDefault()
    setElegido((i) => Math.min(ultimo, Math.max(0, (i ?? ultimo) + paso)))
  }

  const dia = elegido === null ? null : dias[elegido]
  return (
    <section aria-labelledby="titulo-tendencia" className="rounded-lg bg-papel p-4 sm:p-6">
      <h2 id="titulo-tendencia" className="titular text-titulo">Ventas y margen, últimos 28 días</h2>
      <p className="text-tinta-suave">Sin IVA. Hoy sigue en curso.</p>
      <ul className="mt-3 flex gap-5" aria-label="Leyenda">
        {LINEAS.map((l) => (
          <li key={l.nombre} className="flex items-center gap-2 font-semibold">
            <span className="h-0.5 w-5 rounded-full" style={{ background: l.color }} aria-hidden="true" />{l.nombre}
          </li>
        ))}
      </ul>
      <div ref={ref} className="relative mt-2 min-w-0 overflow-hidden">
        <svg
          width={ancho} height={ALTO} role="img" tabIndex={0}
          aria-label="Gráfica de ventas y margen por día. Usa las flechas para recorrer los días; los datos están también en la tabla de debajo."
          onPointerMove={mover} onPointerLeave={() => setElegido(null)} onKeyDown={teclas} onBlur={() => setElegido(null)}
          className="block max-w-full touch-pan-y rounded-md"
        >
          {ejeY.map((v) => (
            <g key={v}>
              <line x1={IZQUIERDA} x2={IZQUIERDA + plotAncho} y1={y(v)} y2={y(v)} stroke="var(--color-rejilla)" strokeWidth="1" />
              <text x={IZQUIERDA - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-tinta-suave text-xs tabular-nums">{eurosEje(v, tope)}</text>
            </g>
          ))}
          {dias.map((d, i) => (i % 7 === ultimo % 7) && (
            <text key={d.fecha} x={x(i)} y={ALTO - 8} textAnchor="middle" className="fill-tinta-suave text-xs">{fechaCorta(d.fecha)}</text>
          ))}
          <path d={`${camino('ventas_centimos')}L${x(ultimo)},${y(0)}L${x(0)},${y(0)}Z`} fill={SERIES[0]} opacity="0.1" />
          {LINEAS.map((l) => (
            <path key={l.nombre} d={camino(l.campo)} fill="none" stroke={l.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {nombresAlFinal && LINEAS.map((l, i) => (
            <text key={l.nombre} x={x(ultimo) + 10} y={finales[i]} dy="0.32em" className="fill-tinta text-sm font-semibold">{l.nombre}</text>
          ))}
          {dia && (
            <g>
              <line x1={x(elegido)} x2={x(elegido)} y1={ARRIBA} y2={ARRIBA + plotAlto} stroke="var(--color-tinta-suave)" strokeWidth="1" />
              {LINEAS.map((l) => (
                <circle key={l.nombre} cx={x(elegido)} cy={y(dia[l.campo])} r="5" fill={l.color} stroke="var(--color-papel)" strokeWidth="2" />
              ))}
            </g>
          )}
        </svg>
        {dia && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-48 rounded-lg border-2 border-rejilla bg-papel p-3 shadow-md"
            style={{ left: Math.min(Math.max(0, x(elegido) - 96), ancho - 192) }}
          >
            <p className="text-sm text-tinta-suave">{diaDeLaSemana(dia.fecha)} {fechaCorta(dia.fecha)}{elegido === ultimo && ' (en curso)'}</p>
            {LINEAS.map((l) => (
              <p key={l.nombre} className="flex items-center gap-2">
                <span className="h-0.5 w-4 rounded-full" style={{ background: l.color }} aria-hidden="true" />
                <span className="font-bold tabular-nums">{euros(dia[l.campo])}</span>
                <span className="text-sm text-tinta-suave">{l.nombre.toLowerCase()}</span>
              </p>
            ))}
            <p className="text-sm text-tinta-suave tabular-nums">{dia.pedidos} pedidos</p>
          </div>
        )}
      </div>
      <TablaDatos
        titulo="Ventas y margen por día"
        columnas={['Día', 'Pedidos', 'Ventas', 'Margen']}
        filas={dias.map((d) => [`${diaDeLaSemana(d.fecha)} ${fechaCorta(d.fecha)}`, d.pedidos, euros(d.ventas_centimos), euros(d.margen_centimos)])}
      />
    </section>
  )
}
