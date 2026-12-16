import { Link } from 'react-router'
import { leerCarta, urlQr } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import { botonPrincipal, botonSecundario } from '../estilos.js'
import { useConsulta } from '../usarConsulta.js'

export default function Inicio() {
  const { datos: carta, sinConexion } = useConsulta((previa) => previa ?? leerCarta(), 2500)
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <title>QR de las mesas - La Comanda</title>
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="titular text-titulo">QR de las mesas</h1>
          <p className="text-tinta-suave">Cada código abre la carta de su mesa.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/cocina" className={`${botonSecundario} inline-flex w-auto! items-center`}>Abrir cocina</Link>
          <Link to="/panel" className={`${botonSecundario} inline-flex w-auto! items-center`}>Abrir panel</Link>
          <button type="button" onClick={() => window.print()} className={`${botonPrincipal} w-auto!`}>Imprimir los QR</button>
        </div>
      </div>
      {sinConexion && <div className="mt-4"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}
      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 print:mt-0 print:grid-cols-3">
        {Array.from({ length: carta?.mesas ?? 0 }, (_, i) => i + 1).map((mesa) => (
          <li key={mesa} className="break-inside-avoid rounded-lg bg-papel p-4 text-center print:border-2 print:border-linea">
            <h2 className="titular text-2xl">Mesa {mesa}</h2>
            {urlQr(mesa) ? (
              <img src={urlQr(mesa)} alt={`Código QR de la mesa ${mesa}`} width="200" height="200" className="mx-auto mt-2 aspect-square w-full max-w-50" />
            ) : (
              <p className="mt-2 grid aspect-square place-items-center rounded-lg border-2 border-dashed border-control p-2 text-sm text-tinta-suave">
                El QR lo crea el servidor. Con datos de prueba no hay.
              </p>
            )}
            <Link to={`/mesa/${mesa}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-boli underline print:hidden">
              Abrir la mesa {mesa}
            </Link>
          </li>
        ))}
        {!carta && Array.from({ length: 15 }, (_, i) => <li key={i} className="h-64 rounded-lg bg-linea motion-safe:animate-pulse" />)}
      </ul>
    </main>
  )
}
