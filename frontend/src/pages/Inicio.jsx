import { Link } from 'react-router'
import { fijarRestaurante, leerCarta } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import CodigosQr from '../components/CodigosQr.jsx'
import { botonPrincipal, botonSecundario } from '../estilos.js'
import { useConsulta } from '../usarConsulta.js'

// Portada: los QR de la demo y la entrada de los dueños (etapa 5).
export default function Inicio() {
  fijarRestaurante(null)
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
      <p className="mt-4 print:hidden">
        ¿Tienes un restaurante?{' '}
        <Link to="/registro" className="font-semibold text-boli underline">Crea tu cuenta</Link> o{' '}
        <Link to="/entrar" className="font-semibold text-boli underline">entra</Link> para editar tu carta.
      </p>
      {sinConexion && <div className="mt-4"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}
      <CodigosQr mesas={carta?.mesas} />
    </main>
  )
}
