import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { botonPrincipal } from '../../estilos.js'
import { euros, nombresDe } from '../../formato.js'
import Hoja from '../Hoja.jsx'

const botonCantidad = 'grid size-12 place-items-center rounded-lg border-2 border-control bg-papel hover:bg-boli-claro disabled:text-linea'
const NO_CONSTA = 'No consta, pregunta en cocina'

function Ficha({ plato, alergenos }) {
  const nombres = (codigos) => nombresDe(codigos, alergenos).join(', ')
  const ingredientes = plato.ingredientes
    .map((i) => (i.alergenos.length ? `${i.nombre} (${nombres(i.alergenos)})` : i.nombre))
    .join(', ')
  const filas = [
    ['Ingredientes', ingredientes],
    ['Alérgenos', nombres(plato.alergenos) || 'La ficha no indica ninguno de los 14'],
    ['Posibles trazas', nombres(plato.trazas) || 'La ficha no indica ninguna'],
  ]
  return (
    <dl className="mt-4 space-y-2">
      {filas.map(([titulo, texto]) => (
        <div key={titulo}>
          <dt className="font-bold">{titulo}</dt>
          <dd>{plato.ficha_revisada ? texto : NO_CONSTA}</dd>
        </div>
      ))}
      <div className="flex gap-2">
        <dt className="font-bold">Ficha revisada:</dt>
        <dd>{plato.ficha_revisada ? 'sí' : 'no'}</dd>
      </div>
    </dl>
  )
}

// `linea` llega cuando se edita o se sustituye un plato ya pedido: conserva su cantidad y su nota.
export default function HojaPlato({ plato, linea, alergenos, alGuardar, alCerrar }) {
  const [cantidad, setCantidad] = useState(linea?.cantidad ?? 1)
  const [nota, setNota] = useState(linea?.nota ?? '')

  return (
    <Hoja titulo={plato.nombre} alCerrar={alCerrar}>
      <div className="mt-2 flex items-center gap-4">
        <img src={`/platos/${plato.id}.svg`} alt="" width="128" height="128" className="size-32 shrink-0" />
        <div className="min-w-0">
          <p>{plato.descripcion}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{euros(plato.precio_centimos)}</p>
        </div>
      </div>
      <Ficha plato={plato} alergenos={alergenos} />
      <p className="mt-3 font-semibold">Consulta al personal si tienes alguna alergia</p>

      <form method="dialog" onSubmit={() => alGuardar({ plato_id: plato.id, cantidad, nota: nota.trim() })} className="mt-4">
        <label htmlFor="nota" className="block font-bold">Nota para cocina</label>
        <p id="nota-ayuda" className="text-tinta-suave">Cambios o alergias, hasta 200 caracteres.</p>
        <textarea
          id="nota"
          aria-describedby="nota-ayuda"
          maxLength={200}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Ejemplo: sin cebolla"
          className="mt-2 min-h-24 w-full rounded-lg border-2 border-control bg-papel p-3 font-boli text-nota text-boli placeholder:text-tinta-suave"
        />
        <div className="sticky bottom-0 flex items-center gap-3 bg-papel py-3">
          <div role="group" aria-label="Cantidad" className="flex shrink-0 items-center">
            <button type="button" aria-label="Quitar uno" disabled={cantidad === 1} onClick={() => setCantidad(cantidad - 1)} className={botonCantidad}>
              <Minus aria-hidden="true" />
            </button>
            <output className="w-9 text-center text-lg font-bold tabular-nums">{cantidad}</output>
            <button type="button" aria-label="Añadir uno" disabled={cantidad === 20} onClick={() => setCantidad(cantidad + 1)} className={botonCantidad}>
              <Plus aria-hidden="true" />
            </button>
          </div>
          <button className={botonPrincipal}>{linea ? 'Guardar' : 'Añadir'}</button>
        </div>
      </form>
    </Hoja>
  )
}
