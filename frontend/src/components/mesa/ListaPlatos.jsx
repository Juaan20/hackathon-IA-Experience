import { Plus } from 'lucide-react'
import { euros } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import ImagenPlato, { esFoto } from '../ImagenPlato.jsx'
import { AvisoPlato, Pictogramas } from './AlergiasPlato.jsx'

function FilaPlato({ plato, misAlergias, alergenos, alElegir }) {
  const { t, tr } = useIdioma()
  const agotado = Boolean(plato.agotado)
  return (
    <li>
      <button
        type="button"
        disabled={agotado}
        onClick={() => alElegir(plato)}
        className="carta-plato group flex w-full items-start gap-4 rounded-2xl px-1 py-4 text-left transition-[background-color,scale] duration-200 hover:bg-boli-claro/60 motion-safe:active:scale-[0.985] disabled:hover:bg-transparent motion-safe:disabled:active:scale-100"
      >
        <ImagenPlato imagen={plato.imagen} className="size-24 rounded-full! transition-transform duration-500 motion-safe:group-hover:rotate-12 motion-safe:group-hover:scale-105" agotado={agotado} />
        <span className="min-w-0 flex-1 space-y-1.5 py-0.5">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className={`min-w-0 text-lg leading-tight font-bold ${agotado ? 'text-tinta-suave line-through' : ''}`}>{tr(plato.nombre)}</span>
            <span className={`shrink-0 text-lg font-bold tabular-nums ${agotado ? 'text-tinta-suave line-through' : ''}`}>
              {euros(plato.precio_centimos)}
            </span>
          </span>
          {agotado && (
            <span className="inline-flex min-h-7 items-center rounded-md bg-tinta px-2.5 text-sm font-bold text-white">{t.agotado}</span>
          )}
          {plato.descripcion && <span className="line-clamp-2 block leading-snug text-tinta-suave">{tr(plato.descripcion)}</span>}
          <Pictogramas plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
          <AvisoPlato plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
        </span>
        {!agotado && <Mas className="self-center" />}
      </button>
    </li>
  )
}

const Mas = ({ className = '' }) => (
  <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-full bg-sol transition-[background-color,scale] group-hover:bg-sol-fuerte motion-safe:group-hover:scale-110 ${className}`}>
    <Plus className="size-5" />
  </span>
)

// El primer plato de la carta, en grande: entra rodando sobre un disco amarillo.
function PlatoDestacado({ plato, misAlergias, alergenos, alElegir }) {
  const { tr } = useIdioma()
  return (
    <li className="lg:col-span-2">
      <button type="button" onClick={() => alElegir(plato)} className="group flex w-full flex-col items-center gap-5 px-2 pt-5 pb-7 text-center sm:flex-row sm:gap-12 sm:px-8 sm:text-left">
        <span className="disco size-60 shrink-0 sm:size-64">
          <ImagenPlato imagen={plato.imagen} perezosa={false} className="plato-bota relative size-full rounded-full! transition-[rotate] duration-700 motion-safe:group-hover:rotate-12" />
        </span>
        <span className="flex min-w-0 flex-col items-center gap-3 sm:items-start">
          <span className="titular text-2xl leading-tight sm:text-3xl">{tr(plato.nombre)}</span>
          {plato.descripcion && <span className="max-w-prose leading-snug text-tinta-suave">{tr(plato.descripcion)}</span>}
          <Pictogramas plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
          <AvisoPlato plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
          <span className="inline-flex min-h-12 items-center gap-2 rounded-full bg-sol px-6 text-lg font-bold tabular-nums transition-colors group-hover:bg-sol-fuerte">
            <Plus aria-hidden="true" className="size-5" />{euros(plato.precio_centimos)}
          </span>
        </span>
      </button>
    </li>
  )
}

export default function ListaPlatos({ carta, misAlergias, alElegir }) {
  const { tr } = useIdioma()
  const destacado = carta.platos.find((p) => esFoto(p.imagen) && !p.agotado)?.id
  return carta.categorias.map(({ id, nombre }) => {
    const platos = carta.platos.filter((p) => p.categoria_id === id)
    if (!platos.length) return null
    return (
      <section key={id} id={`categoria-${id}`} data-categoria={id} aria-labelledby={`titulo-${id}`} className="scroll-mt-36 px-3 pt-10 md:px-0">
        <h2 id={`titulo-${id}`} className="titular px-1 text-[clamp(1.75rem,7vw,2.75rem)] leading-none">
          {tr(nombre)}
        </h2>
        <ul className="mt-4 divide-y divide-linea border-y border-linea lg:gap-x-8! lg:gap-y-0!">
          {platos.map((plato) => {
            const Plato = plato.id === destacado ? PlatoDestacado : FilaPlato
            return <Plato key={plato.id} plato={plato} misAlergias={misAlergias} alergenos={carta.alergenos} alElegir={alElegir} />
          })}
        </ul>
      </section>
    )
  })
}
