import { useState } from 'react'
import { DIAS, euros } from '../../formato.js'
import TablaDatos from './TablaDatos.jsx'
import { eurosCortos, eurosEje, marcas, mediasPorDia, SERIES, useAncho } from './graficos.js'

// Media de ventas por día de la semana (dataviz: énfasis, el mejor día en azul y el resto en gris).
// Hoy no cuenta porque aún no ha acabado.
const NOMBRE_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const [ALTO, ARRIBA, ABAJO, IZQUIERDA] = [220, 24, 28, 56]

export default function GraficoSemana({ dias }) {
  const [ref, ancho] = useAncho(360)
  const [elegido, setElegido] = useState(null)
  const medias = mediasPorDia(dias)
  const mejor = medias.reduce((a, b) => (b.media > a.media ? b : a))
  const ejeY = marcas(mejor.media, 3)
  const tope = ejeY.at(-1)
  const plotAncho = Math.max(140, ancho - IZQUIERDA - 8)
  const plotAlto = ALTO - ARRIBA - ABAJO
  const banda = plotAncho / medias.length
  const grosor = Math.min(24, banda - 8)
  const y = (v) => ARRIBA + plotAlto - (v / tope) * plotAlto
  // Columna con el extremo de datos redondeado (4 px) y la base recta.
  const columna = (xc, v) => {
    const alto = Math.max(0, y(0) - y(v))
    const r = Math.min(4, alto, grosor / 2)
    const [x0, x1, base] = [xc - grosor / 2, xc + grosor / 2, y(0)]
    return `M${x0},${base}V${base - alto + r}Q${x0},${base - alto} ${x0 + r},${base - alto}H${x1 - r}Q${x1},${base - alto} ${x1},${base - alto + r}V${base}Z`
  }
  const caja = elegido === null ? null : medias[elegido]

  return (
    <section aria-labelledby="titulo-semana" className="rounded-lg bg-papel p-4 sm:p-6">
      <h2 id="titulo-semana" className="titular text-titulo">Qué día vendes más</h2>
      <p className="text-tinta-suave">Media de ventas sin IVA de cada día, últimas 4 semanas. El mejor: <strong className="text-tinta">los {DIAS[mejor.n]}</strong>.</p>
      <div ref={ref} className="relative mt-3 min-w-0 overflow-hidden">
        <svg width={ancho} height={ALTO} role="group" aria-label={`Media de ventas por día de la semana. El mejor día son los ${DIAS[mejor.n]}, con ${euros(mejor.media)}.`} className="block max-w-full">
          {ejeY.map((v) => (
            <g key={v}>
              <line x1={IZQUIERDA} x2={IZQUIERDA + plotAncho} y1={y(v)} y2={y(v)} stroke="var(--color-rejilla)" strokeWidth="1" />
              <text x={IZQUIERDA - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-tinta-suave text-xs tabular-nums">{eurosEje(v, tope)}</text>
            </g>
          ))}
          {medias.map((m, i) => {
            const xc = IZQUIERDA + banda * (i + 0.5)
            const esMejor = m === mejor
            return (
              <g
                key={m.n} tabIndex={0} role="img" aria-label={`Los ${DIAS[m.n]}: ${euros(m.media)} de media`}
                onPointerEnter={() => setElegido(i)} onPointerLeave={() => setElegido(null)}
                onFocus={() => setElegido(i)} onBlur={() => setElegido(null)}
                className="outline-none"
              >
                <rect x={xc - banda / 2} y={ARRIBA} width={banda} height={plotAlto} fill="transparent" />
                <path className="columna-crece" style={{ '--retraso': `${i * 60}ms` }} d={columna(xc, m.media)} fill={esMejor ? SERIES[0] : 'var(--color-control)'} opacity={elegido === null || elegido === i ? 1 : 0.6} />
                {esMejor && <text x={xc} y={y(m.media) - 6} textAnchor="middle" className="fill-tinta text-xs font-bold">{eurosCortos(m.media)}</text>}
                <text x={xc} y={ALTO - 8} textAnchor="middle" className={`text-xs ${esMejor ? 'fill-tinta font-bold' : 'fill-tinta-suave'}`}>{NOMBRE_CORTO[m.n]}</text>
              </g>
            )
          })}
        </svg>
        {caja && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-44 rounded-lg border-2 border-rejilla bg-papel p-3 shadow-md"
            style={{ left: Math.min(Math.max(0, IZQUIERDA + banda * (elegido + 0.5) - 88), ancho - 176) }}
          >
            <p className="font-bold tabular-nums">{euros(caja.media)}</p>
            <p className="text-sm text-tinta-suave">media de los {DIAS[caja.n]} ({caja.dias} días)</p>
          </div>
        )}
      </div>
      <TablaDatos
        titulo="Media de ventas por día de la semana"
        columnas={['Día', 'Días contados', 'Media de ventas']}
        filas={medias.map((m) => [`Los ${DIAS[m.n]}`, m.dias, euros(m.media)])}
      />
    </section>
  )
}
