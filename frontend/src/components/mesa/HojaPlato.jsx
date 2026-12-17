import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { botonPrincipal, etiquetaCambio } from '../../estilos.js'
import { euros } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import AlergenoIcono from '../AlergenoIcono.jsx'
import DietaIcono from '../DietaIcono.jsx'
import ImagenPlato from '../ImagenPlato.jsx'
import { esFoto } from '../imagen.js'
import { AvisoPlato } from './AlergiasPlato.jsx'
import HojaCliente from './HojaCliente.jsx'

const botonCantidad = 'grid size-12 place-items-center rounded-full border-2 border-control bg-papel hover:bg-boli-claro disabled:text-linea'

// Pictogramas con su nombre escrito al lado; los que chocan con «Mis alergias», en rojo.
function ListaAlergenos({ codigos, misAlergias, alergenos }) {
  const { nombres } = useIdioma()
  return (
    <ul className="mt-1.5 flex flex-wrap gap-2">
      {codigos.map((c) => {
        const choca = misAlergias.includes(c)
        return (
          <li
            key={c}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full py-1 pr-3 pl-1 font-semibold ${
              choca ? 'border-2 border-alergia bg-alergia-claro text-alergia' : 'bg-barra'
            }`}
          >
            <AlergenoIcono codigo={c} nombre={nombres([c], alergenos)[0]} decorativo />
            {nombres([c], alergenos)[0]}
          </li>
        )
      })}
    </ul>
  )
}

function Ficha({ plato, misAlergias, alergenos }) {
  const { t, nombres, unir, tr } = useIdioma()
  if (!plato.ficha_revisada) return <p className="mt-4 font-semibold">{t.noConsta}</p>
  const ingredientes = plato.ingredientes
    .map((i) => (i.alergenos.length ? `${tr(i.nombre)} (${unir(nombres(i.alergenos, alergenos))})` : tr(i.nombre)))
    .join(', ')
  return (
    <dl className="mt-4 space-y-4">
      {ingredientes && (
        <div>
          <dt className="font-bold">{t.ingredientes}</dt>
          <dd className="leading-snug">{ingredientes}</dd>
        </div>
      )}
      <div>
        <dt className="font-bold">{t.alergenos}</dt>
        <dd>
          {plato.alergenos.length
            ? <ListaAlergenos codigos={plato.alergenos} misAlergias={misAlergias} alergenos={alergenos} />
            : t.fichaNoIndica14}
        </dd>
      </div>
      {plato.trazas.length > 0 && (
        <div>
          <dt className="font-bold">{t.trazasTitulo}</dt>
          <dd><ListaAlergenos codigos={plato.trazas} misAlergias={misAlergias} alergenos={alergenos} /></dd>
        </div>
      )}
    </dl>
  )
}

// `linea` llega cuando se edita o se sustituye un plato ya pedido: conserva su cantidad y su nota.
export default function HojaPlato({ plato, linea, alergenos, misAlergias = [], alGuardar, alCerrar }) {
  const { t, tr } = useIdioma()
  const [cantidad, setCantidad] = useState(linea?.cantidad ?? 1)
  const [nota, setNota] = useState(linea?.nota ?? '')
  const agotado = Boolean(plato.agotado)
  const dieta = plato.ficha_revisada ? (plato.vegano ? t.vegano : plato.vegetariano ? t.vegetariano : null) : null

  return (
    <HojaCliente titulo={tr(plato.nombre)} alCerrar={alCerrar}>
      {esFoto(plato.imagen) && (
        <ImagenPlato imagen={plato.imagen} className="mt-3 aspect-[4/3] max-h-64 w-full" agotado={agotado} perezosa={false} />
      )}
      <div className="mt-3 flex items-center gap-4">
        {!esFoto(plato.imagen) && <ImagenPlato imagen={plato.imagen} className="size-32" agotado={agotado} perezosa={false} />}
        <div className="min-w-0 space-y-2">
          <p className="leading-snug">{tr(plato.descripcion)}</p>
          <p className={`text-2xl font-bold tabular-nums ${agotado ? 'text-tinta-suave line-through' : ''}`}>{euros(plato.precio_centimos)}</p>
          {agotado && <p className="inline-flex min-h-7 items-center rounded-md bg-tinta px-2.5 text-sm font-bold text-white">{t.agotado}</p>}
          {dieta && (
            <p className={`${etiquetaCambio} w-fit gap-1.5`}>
              <DietaIcono codigo={plato.vegano ? 'vegano' : 'vegetariano'} nombre={dieta} tamano="sm" decorativo />
              {dieta}
            </p>
          )}
        </div>
      </div>
      {misAlergias.length > 0 && (
        <div className="mt-4"><AvisoPlato plato={plato} misAlergias={misAlergias} alergenos={alergenos} /></div>
      )}
      <Ficha plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
      <p className="mt-4 font-semibold">{t.consultaPersonal}</p>

      {!agotado && (
        <form method="dialog" onSubmit={() => alGuardar({ plato_id: plato.id, cantidad, nota: nota.trim() })} className="mt-4">
          <label htmlFor="nota" className="block font-bold">{t.notaCocina}</label>
          <p id="nota-ayuda" className="text-tinta-suave">{t.notaAyuda}</p>
          <textarea
            id="nota"
            aria-describedby="nota-ayuda"
            maxLength={200}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder={t.notaEjemplo}
            className="mt-2 min-h-24 w-full rounded-lg border-2 border-control bg-papel p-3 font-boli text-nota text-boligrafo placeholder:text-tinta-suave"
          />
          <div className="sticky bottom-0 flex items-center gap-3 bg-papel py-3">
            <div role="group" aria-label={t.cantidad} className="flex shrink-0 items-center">
              <button type="button" aria-label={t.quitarUno} disabled={cantidad === 1} onClick={() => setCantidad(cantidad - 1)} className={botonCantidad}>
                <Minus aria-hidden="true" />
              </button>
              <output className="w-9 text-center text-lg font-bold tabular-nums">{cantidad}</output>
              <button type="button" aria-label={t.anadirUno} disabled={cantidad === 20} onClick={() => setCantidad(cantidad + 1)} className={botonCantidad}>
                <Plus aria-hidden="true" />
              </button>
            </div>
            <button className={botonPrincipal}>{linea ? t.guardar : t.anadir}</button>
          </div>
        </form>
      )}
      {agotado && <div className="pb-5" />}
    </HojaCliente>
  )
}
