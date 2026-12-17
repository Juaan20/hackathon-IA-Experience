import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { leerEnlacesMesas, urlQr } from '../api.js'

// Un QR por mesa, listo para imprimir. Etapa 8: el QR y el enlace llevan el token secreto de la mesa,
// así que los da el servidor solo al dueño. `version` cambia al regenerar los QR para volver a pedirlos.
export default function CodigosQr({ mesas, version = 0 }) {
  const [enlaces, setEnlaces] = useState(null)
  useEffect(() => {
    let vigente = true
    leerEnlacesMesas().then((leidos) => vigente && setEnlaces(leidos), () => vigente && setEnlaces([]))
    return () => {
      vigente = false
    }
  }, [mesas, version])
  const enlaceDe = (mesa) => enlaces?.find((e) => e.mesa === mesa)?.ruta

  return (
    <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 print:mt-0 print:grid-cols-3">
      {Array.from({ length: mesas ?? 0 }, (_, i) => i + 1).map((mesa) => (
        <li key={mesa} className="break-inside-avoid rounded-lg bg-papel p-4 text-center print:border-2 print:border-linea">
          <h2 className="titular text-2xl">Mesa {mesa}</h2>
          {urlQr(mesa) ? (
            <img src={`${urlQr(mesa)}?v=${version}`} alt={`Código QR de la mesa ${mesa}`} width="200" height="200" className="mx-auto mt-2 aspect-square w-full max-w-50" />
          ) : (
            <p className="mt-2 grid aspect-square place-items-center rounded-lg border-2 border-dashed border-control p-2 text-sm text-tinta-suave">
              El QR lo crea el servidor. Con datos de prueba no hay.
            </p>
          )}
          {enlaceDe(mesa) && (
            <Link to={enlaceDe(mesa)} className="mt-2 inline-flex min-h-11 items-center font-semibold text-boli underline print:hidden">
              Abrir la mesa {mesa}
            </Link>
          )}
        </li>
      ))}
      {mesas == null && Array.from({ length: 15 }, (_, i) => <li key={i} className="h-64 rounded-lg bg-linea motion-safe:animate-pulse" />)}
    </ul>
  )
}
