import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import AvisoApp from '../AvisoApp.jsx'
import BotonAgotado from '../dueno/BotonAgotado.jsx'

// Reto 4: porcentaje de la previsión de hoy a partir del cual se avisa. En enteros para no tener errores de redondeo.
export const UMBRAL_QUEDA_POCO = 80

function avisoDe({ vendidas, prevision }) {
  if (vendidas > prevision) return 'superada'
  if (vendidas * 100 >= prevision * UMBRAL_QUEDA_POCO) return 'queda_poco'
  return null
}

// `platos` es `vendido_hoy` del panel: se refresca con su consulta (3 s).
export default function QuedaPoco({ platos }) {
  // Agotado recién cambiado aquí: vale hasta que llega la consulta siguiente (otro `platos`); desde ahí manda el servidor.
  const [cambios, setCambios] = useState({})
  const [error, setError] = useState(null)
  const avisos = (platos ?? []).map((p) => ({ ...p, aviso: avisoDe(p) })).filter((p) => p.aviso)
  if (avisos.length === 0) return null

  return (
    <section aria-labelledby="titulo-queda-poco" className="space-y-3 rounded-lg border-2 border-revisar-borde bg-revisar p-4">
      <h2 id="titulo-queda-poco" className="titular flex items-center gap-2 text-titulo">
        <TriangleAlert aria-hidden="true" className="size-6" />
        Queda poco
      </h2>
      <p className="text-sm">Comparado con la previsión de hoy. No se mide lo que queda en cocina.</p>
      {error && <AvisoApp>{error}</AvisoApp>}
      <ul aria-live="polite" className="divide-y divide-revisar-borde/30">
        {avisos.map((p) => {
          const cambio = cambios[p.plato_id]
          const plato = { id: p.plato_id, nombre: p.nombre, agotado: cambio?.platos === platos ? cambio.agotado : p.agotado }
          return (
            <li key={p.plato_id} className="flex items-center gap-3 py-2">
              <p className="min-w-0 flex-1">
                <span className="block font-bold">{p.aviso === 'superada' ? `Previsión superada: ${p.nombre}` : `Queda poco de ${p.nombre}`}</span>
                <span className="text-sm tabular-nums">Vendidas {p.vendidas} de {p.prevision} previstas</span>
              </p>
              <BotonAgotado
                plato={plato}
                alCambiar={(nuevo) => setCambios((previos) => ({ ...previos, [p.plato_id]: { agotado: nuevo.agotado, platos } }))}
                alError={setError}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
