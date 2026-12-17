import { diaCompleto, hora, margenConSigno } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'
import Cifras from './Cifras.jsx'

// `hoy` y `tendencia` llegan de la consulta del panel (Panel.jsx), que se repite cada 3 s.
export default function Hoy({ hoy, tendencia, sinConexion }) {
  const [ultima, ...anteriores] = hoy?.ultimas ?? []

  return (
    <section aria-labelledby="titulo-hoy" className="hoja px-4 pt-5 sm:px-8 sm:pt-7">
      <h2 id="titulo-hoy" className="titular text-titulo">Hoy{hoy && `, ${diaCompleto(hoy.fecha)}`}</h2>
      {sinConexion && <div className="mt-3"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}
      {!hoy && (
        <div role="status" aria-label="Cargando las ventas de hoy" className="mt-4 space-y-4 pb-4">
          <div className="h-32 rounded-lg bg-linea motion-safe:animate-pulse" />
          <div className="h-20 rounded-lg bg-linea motion-safe:animate-pulse" />
        </div>
      )}
      {hoy && (
        <>
          <Cifras hoy={hoy} tendencia={tendencia} />
          <div className="mt-6 grid gap-6 border-t-2 border-linea pt-5 lg:grid-cols-2">
            {ultima ? (
              <div>
                <p className="text-lg text-tinta-suave">Última venta, a las <span className="tabular-nums">{hora(ultima.enviado_en)}</span></p>
                <p aria-live="polite" aria-atomic="true" className="mt-1 text-2xl leading-snug font-semibold wrap-break-word">
                  <Venta venta={ultima} />
                </p>
              </div>
            ) : (
              <p className="px-6 py-12 text-center text-tinta-suave">Todavía no hay ventas hoy. Las nuevas aparecen aquí solas.</p>
            )}
            {anteriores.length > 0 && (
              <div>
                <h3 className="font-bold">Ventas anteriores</h3>
                <ol className="mt-1 divide-y divide-linea">
                  {anteriores.map((venta) => (
                    <li key={venta.numero} className="flex gap-3 py-2">
                      <span className="text-tinta-suave tabular-nums">{hora(venta.enviado_en)}</span>
                      <span className="min-w-0"><Venta venta={venta} /></span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

function Venta({ venta }) {
  return (
    <>
      <span className="whitespace-nowrap">Mesa {venta.mesa}</span> · {venta.resumen} ·{' '}
      <span className="font-bold whitespace-nowrap text-boli">{margenConSigno(venta.margen_centimos)}</span>
    </>
  )
}
