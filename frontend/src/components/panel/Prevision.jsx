import { useState } from 'react'
import { leerPrevision } from '../../api.js'
import { campo } from '../../estilos.js'
import { DIAS, diaCompleto, diaYMes, hoyEnMadrid, sumarDias, unirConY } from '../../formato.js'
import { useConsulta } from '../../usarConsulta.js'
import AvisoApp from '../AvisoApp.jsx'

// Reto 4: la media va con un decimal junto a la cifra que preparar, para que decida el dueño.
const formatoMedia = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const rango = ({ minimo, maximo }) => (minimo === maximo ? `${minimo} cada día` : `Entre ${minimo} y ${maximo}`)

export default function Prevision() {
  const [elegida, setElegida] = useState(null)
  const hoy = hoyEnMadrid()
  const fechas = [0, 1, 2, 3, 4, 5, 6].map((dias) => sumarDias(hoy, dias))
  const fecha = fechas.includes(elegida) ? elegida : fechas[1] // si ha pasado la medianoche, la elegida puede no valer
  const cuando = ['hoy', 'mañana'][fechas.indexOf(fecha)] ?? `el ${diaCompleto(fecha)}`

  return (
    <section aria-labelledby="titulo-prevision" className="rounded-lg bg-papel p-4 sm:p-6">
      <h2 id="titulo-prevision" className="titular text-titulo">Preparar {cuando}</h2>
      <label htmlFor="fecha" className="mt-3 block font-semibold">Para qué día</label>
      <select id="fecha" value={fecha} onChange={(e) => setElegida(e.target.value)} className={campo}>
        {fechas.map((f, i) => <option key={f} value={f}>{['Hoy, ', 'Mañana, '][i]}{diaCompleto(f)}</option>)}
      </select>
      <Platos key={fecha} fecha={fecha} />
    </section>
  )
}

// Solo usa fechas pasadas: una vez leída no cambia y no se vuelve a pedir.
function Platos({ fecha }) {
  const { datos, sinConexion } = useConsulta((previa) => previa ?? leerPrevision(fecha), 3000)

  return (
    <div className="mt-4">
      {sinConexion && <div className="mb-3"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}
      {!datos && (
        <div role="status" aria-label="Cargando la previsión" className="space-y-3">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-12 rounded-lg bg-linea motion-safe:animate-pulse" />)}
        </div>
      )}
      {datos && (
        <p>
          Media de los {datos.fechas_usadas.length} {DIAS[datos.dia_semana]} anteriores: {unirConY(datos.fechas_usadas.map(diaYMes))}. Se redondea hacia arriba; al lado tienes la media.
        </p>
      )}
      {datos?.platos.length === 0 && (
        <p className="px-6 py-12 text-center text-tinta-suave">No hubo ventas en esas fechas. Prueba con otro día.</p>
      )}
      {datos?.platos.length > 0 && !datos.platos.some((p) => p.tiene_historia) && (
        <p className="mt-3 text-tinta-suave">No hubo pedidos en esas fechas: sin datos para prever.</p>
      )}
      {datos?.platos.length > 0 && (
        <table className="mt-3 w-full text-left">
          <caption className="sr-only">Unidades que preparar por plato</caption>
          <thead className="border-b-2 border-linea text-tinta-suave">
            <tr>
              <th scope="col" className="py-2 font-semibold">Plato</th>
              <th scope="col" className="py-2 pl-3 text-right font-semibold">Preparar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {datos.platos.map((plato) => (
              <tr key={plato.plato_id}>
                <th scope="row" className="py-2 font-bold">
                  {plato.nombre}
                  <span className="block text-sm font-normal text-tinta-suave tabular-nums">
                    {plato.tiene_historia ? `${rango(plato)} · vendidas ${unirConY(plato.unidades.map(String))}` : 'Sin datos'}
                  </span>
                </th>
                {plato.tiene_historia ? (
                  <td className="pl-3 text-right tabular-nums">
                    <span className="text-2xl font-bold">{plato.preparar}</span>
                    <span className="block text-sm text-tinta-suave">media {formatoMedia.format(plato.media)}</span>
                  </td>
                ) : (
                  <td className="pl-3 text-right font-semibold text-tinta-suave">Sin datos</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
