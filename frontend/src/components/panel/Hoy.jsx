import { leerPanel } from '../../api.js'
import { diaCompleto, euros, hora, margenConSigno } from '../../formato.js'
import { useConsulta } from '../../usarConsulta.js'
import AvisoApp from '../AvisoApp.jsx'

export default function Hoy() {
  const { datos: hoy, sinConexion } = useConsulta(async () => (await leerPanel()).hoy, 3000)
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
          {ultima ? (
            <div className="mt-4">
              <p className="text-lg text-tinta-suave">Última venta, a las <span className="tabular-nums">{hora(ultima.enviado_en)}</span></p>
              <p aria-live="polite" aria-atomic="true" className="titular text-[clamp(2rem,0.75rem+4.5vw,4.5rem)] leading-tight wrap-break-word">
                <Venta venta={ultima} />
              </p>
            </div>
          ) : (
            <p className="px-6 py-12 text-center text-tinta-suave">Todavía no hay ventas hoy. Las nuevas aparecen aquí solas.</p>
          )}
          <div className="mt-6 grid gap-6 border-t-2 border-linea pt-5 lg:grid-cols-2">
            <dl className="flex flex-wrap content-start gap-x-8 gap-y-3">
              {[['Pedidos', hoy.pedidos], ['Ventas sin IVA', euros(hoy.ventas_centimos)], ['Margen', euros(hoy.margen_centimos)]].map(([nombre, valor]) => (
                <div key={nombre}>
                  <dt className="text-tinta-suave">{nombre}</dt>
                  <dd className="titular text-3xl">{valor}</dd>
                </div>
              ))}
            </dl>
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
