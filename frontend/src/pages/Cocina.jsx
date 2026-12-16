import { useParams } from 'react-router'
import { fijarRestaurante, leerCarta, leerCocina } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import Comanda from '../components/cocina/Comanda.jsx'
import PuertaClave from '../components/PuertaClave.jsx'
import { useConsulta } from '../usarConsulta.js'

const COLUMNAS = [['recibido', 'Recibido'], ['preparando', 'Preparando'], ['listo', 'Listo']]

export default function Cocina() {
  const { rid } = useParams()
  fijarRestaurante(rid) // /r/:rid/cocina: el enlace de cocina que da el dueño
  return (
    <PuertaClave>
      <Tablero />
    </PuertaClave>
  )
}

function Tablero() {
  const { datos: carta } = useConsulta((previa) => previa ?? leerCarta(), 2500)
  const { datos: pedidos, sinConexion, escribir } = useConsulta(async () => (await leerCocina()).pedidos, 2000)

  return (
    <>
      <title>{`Cocina - ${carta?.restaurante ?? 'La Comanda'}`}</title>
      <main className="cocina min-h-dvh bg-cocina p-5 text-xl text-cocina-texto">
        <h1 className="titular text-4xl">Cocina{carta ? ` · ${carta.restaurante}` : ''}</h1>
        {sinConexion && <div className="mt-3"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}

        {pedidos?.length === 0 ? (
          <p className="px-6 py-12 text-center text-cocina-suave">Sin comandas. Las nuevas aparecen aquí solas.</p>
        ) : (
          <div className="mt-4 grid items-start gap-4 md:grid-cols-3">
            {COLUMNAS.map(([estado, titulo]) => (
              <section key={estado} aria-label={titulo} className="min-w-0">
                <h2 className="mb-3 font-bold">{titulo}</h2>
                <div className="space-y-4">
                  {pedidos?.filter((p) => p.estado === estado).map((pedido) => (
                    <Comanda
                      key={pedido.codigo}
                      pedido={pedido}
                      alergenos={carta?.alergenos}
                      alCambiar={(nuevo) => escribir((previos) => previos?.map((p) => (p.codigo === nuevo.codigo ? nuevo : p)) ?? null)}
                    />
                  ))}
                  {!pedidos && <div className="h-48 rounded-lg bg-cocina-ficha motion-safe:animate-pulse" />}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
