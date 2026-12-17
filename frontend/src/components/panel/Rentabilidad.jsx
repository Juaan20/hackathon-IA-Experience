import { useState } from 'react'
import { leerPanel } from '../../api.js'
import { botonSecundario, campo } from '../../estilos.js'
import { DIAS, diaYMes, euros, unidades } from '../../formato.js'
import { useConsulta } from '../../usarConsulta.js'
import AvisoApp from '../AvisoApp.jsx'

// Un plato sin coste (etapa 5) no tiene margen: se dice, no se pinta como 0 €.
const margen = (centimos, sufijo) => (centimos === null ? 'margen sin calcular (falta el coste)' : `${euros(centimos)} ${sufijo}`)
const MEDIDAS = {
  margen_total: { nombre: 'Margen total', valor: (p) => p.margen_total_centimos, texto: (p) => margen(p.margen_total_centimos, 'en total') },
  margen_unidad: { nombre: 'Margen por unidad', valor: (p) => p.margen_unidad_centimos, texto: (p) => margen(p.margen_unidad_centimos, 'por unidad') },
  unidades: { nombre: 'Unidades vendidas', valor: (p) => p.unidades, texto: (p) => unidades(p.unidades) },
}

export default function Rentabilidad() {
  const [dia, setDia] = useState(null)
  const [orden, setOrden] = useState('margen_total')

  return (
    <section aria-labelledby="titulo-rentabilidad" className="rounded-lg bg-papel p-4 sm:p-6">
      <h2 id="titulo-rentabilidad" className="titular text-titulo">Rentabilidad por plato</h2>
      <p className="mt-1 text-tinta-suave">
        Margen = precio sin IVA (10 %) menos coste de ingredientes. No incluye personal ni alquiler.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="dia" className="block font-semibold">Día de la semana</label>
          <select id="dia" value={dia ?? ''} onChange={(e) => setDia(e.target.value === '' ? null : Number(e.target.value))} className={campo}>
            <option value="">Todos los días</option>
            {[1, 2, 3, 4, 5, 6, 0].map((n) => <option key={n} value={n}>Los {DIAS[n]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="orden" className="block font-semibold">Ordenar por</label>
          <select id="orden" value={orden} onChange={(e) => setOrden(e.target.value)} className={campo}>
            {Object.entries(MEDIDAS).map(([codigo, { nombre }]) => <option key={codigo} value={codigo}>{nombre}</option>)}
          </select>
        </div>
      </div>
      {/* Con otra `key` se empieza de cero: ni se ve la respuesta del filtro anterior ni puede llegar tarde. */}
      <Platos key={`${dia} ${orden}`} dia={dia} orden={orden} alVerTodos={() => setDia(null)} />
    </section>
  )
}

function Platos({ dia, orden, alVerTodos }) {
  const { datos, sinConexion } = useConsulta(async () => (await leerPanel({ dia_semana: dia, orden })).rentabilidad, 3000)
  const { valor, texto } = MEDIDAS[orden]
  const otras = Object.values(MEDIDAS).filter((m) => m !== MEDIDAS[orden])
  const mayor = Math.max(1, ...(datos?.platos.map(valor) ?? []))

  return (
    <div className="mt-4">
      {sinConexion && <div className="mb-3"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}
      {!datos && (
        <div role="status" aria-label="Cargando la rentabilidad" className="space-y-4">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-14 rounded-lg bg-linea motion-safe:animate-pulse" />)}
        </div>
      )}
      {datos && <p className="text-tinta-suave">Del {diaYMes(datos.desde)} al {diaYMes(datos.hasta)}{dia !== null && `, solo los ${DIAS[dia]}`}</p>}
      {datos?.platos.length === 0 && (
        <div className="px-6 py-12 text-center text-tinta-suave">
          <p>No hay ventas en estas fechas.</p>
          {dia !== null && <button type="button" onClick={alVerTodos} className={`mt-4 ${botonSecundario}`}>Ver todos los días</button>}
        </div>
      )}
      <ol className="mt-3 space-y-4 empty:hidden">
        {datos?.platos.map((plato) => (
          <li key={plato.plato_id}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-lg leading-snug font-bold">{plato.nombre}</span>
              <span className="shrink-0 font-bold tabular-nums">{texto(plato)}</span>
            </div>
            <div className="mt-1 h-3 rounded-r bg-boli-claro">
              <div className="barra-crece h-full rounded-full bg-boli" style={{ width: `${(Math.max(0, valor(plato)) / mayor) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm text-tinta-suave tabular-nums">{otras.map((m) => m.texto(plato)).join(', ')}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
