import { useState } from 'react'
import { useParams } from 'react-router'
import { fijarRestaurante, leerCarta, leerCocina, reiniciarDemo } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import Comanda from '../components/cocina/Comanda.jsx'
import Hoja from '../components/Hoja.jsx'
import PuertaClave from '../components/PuertaClave.jsx'
import { botonPrincipal } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import { useConsulta } from '../usarConsulta.js'

const COLUMNAS = [['recibido', 'Recibido'], ['preparando', 'Preparando'], ['listo', 'Listo']]

export default function Cocina() {
  const { rid } = useParams()
  fijarRestaurante(rid) // /r/:rid/cocina; sin rid, la demo
  return (
    <PuertaClave>
      <Tablero esDemo={!rid || rid === 'demo'} />
    </PuertaClave>
  )
}

// "Reiniciar datos de prueba" solo existe en la cocina del restaurante de prueba: en otro restaurante borraría datos de verdad.
function Tablero({ esDemo }) {
  const { datos: carta } = useConsulta((previa) => previa ?? leerCarta(), 2500)
  const { datos: pedidos, sinConexion, escribir } = useConsulta(async () => (await leerCocina()).pedidos, 2000)
  const [confirmando, setConfirmando] = useState(false)
  const [reiniciando, setReiniciando] = useState(false)
  const [error, setError] = useState(null)

  async function reiniciar() {
    setReiniciando(true)
    setError(null)
    try {
      await reiniciarDemo()
      escribir(null)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se han podido reiniciar los datos. Inténtalo de nuevo.'))
    } finally {
      setReiniciando(false)
    }
  }

  return (
    <>
      <title>{`Cocina - ${carta?.restaurante ?? 'La Comanda'}`}</title>
      <main className="cocina min-h-dvh bg-cocina p-5 text-xl text-cocina-texto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="titular text-4xl">Cocina{carta && !esDemo ? ` · ${carta.restaurante}` : ''}</h1>
          {esDemo && <button
            type="button"
            disabled={reiniciando}
            onClick={() => setConfirmando(true)}
            className="min-h-12 rounded-lg border-2 border-cocina-borde px-4 text-lg font-semibold hover:bg-cocina-ficha disabled:text-cocina-suave"
          >
            Reiniciar datos de prueba
          </button>}
        </div>
        <div className="mt-3 space-y-3 empty:hidden">
          {sinConexion && <AvisoApp rol="status">Sin conexión, reintentando</AvisoApp>}
          {error && <AvisoApp>{error}</AvisoApp>}
        </div>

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

      {confirmando && (
        <Hoja titulo="¿Reiniciar los datos de prueba?" alCerrar={() => setConfirmando(false)}>
          <p className="mt-2">Se borran todos los pedidos y vuelven los de ejemplo. No se puede deshacer.</p>
          <form method="dialog" onSubmit={reiniciar} className="py-4">
            <button className={botonPrincipal}>Borrar y reiniciar</button>
          </form>
        </Hoja>
      )}
    </>
  )
}
