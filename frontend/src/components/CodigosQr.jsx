import { Link } from 'react-router'
import { urlQr } from '../api.js'

// Un QR por mesa, listo para imprimir. `rid`: restaurante (null = el de las rutas sin restaurante). El servidor crea el QR con la URL estable.
export default function CodigosQr({ mesas, rid = null }) {
  const enlaceMesa = (mesa) => (rid ? `/r/${rid}/mesa/${mesa}` : `/mesa/${mesa}`)
  return (
    <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 print:mt-0 print:grid-cols-3">
      {Array.from({ length: mesas ?? 0 }, (_, i) => i + 1).map((mesa) => (
        <li key={mesa} className="break-inside-avoid rounded-lg bg-papel p-4 text-center print:border-2 print:border-linea">
          <h2 className="titular text-2xl">Mesa {mesa}</h2>
          {urlQr(mesa, rid) ? (
            <img src={urlQr(mesa, rid)} alt={`Código QR de la mesa ${mesa}`} width="200" height="200" className="mx-auto mt-2 aspect-square w-full max-w-50" />
          ) : (
            <p className="mt-2 grid aspect-square place-items-center rounded-lg border-2 border-dashed border-control p-2 text-sm text-tinta-suave">
              El QR lo crea el servidor. Con datos de prueba no hay.
            </p>
          )}
          <Link to={enlaceMesa(mesa)} className="mt-2 inline-flex min-h-11 items-center font-semibold text-boli underline print:hidden">
            Abrir la mesa {mesa}
          </Link>
        </li>
      ))}
      {mesas == null && Array.from({ length: 15 }, (_, i) => <li key={i} className="h-64 rounded-lg bg-linea motion-safe:animate-pulse" />)}
    </ul>
  )
}
