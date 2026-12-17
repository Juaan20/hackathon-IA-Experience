import { Plus } from 'lucide-react'
import { euros } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import DietaIcono from '../DietaIcono.jsx'
import { esFoto } from '../imagen.js'
import ImagenPlato from '../ImagenPlato.jsx'
import { AvisoPlato, Pictogramas } from './AlergiasPlato.jsx'

// Un plato coincide con la dieta solo si la ficha está revisada y lo marca como vegano o vegetariano.
const coincideConDieta = (plato, dieta) => Boolean(plato.ficha_revisada) && (dieta === 'vegano' ? Boolean(plato.vegano) : Boolean(plato.vegetariano))

function FilaPlato({ plato, misAlergias, alergenos, dieta, alElegir }) {
  const { t, tr } = useIdioma()
  const agotado = Boolean(plato.agotado)
  const atenuado = Boolean(dieta) && !coincideConDieta(plato, dieta)
  return (
    <li>
      <button
        type="button"
        disabled={agotado}
        onClick={() => alElegir(plato)}
        className={`carta-plato group flex w-full items-start gap-4 rounded-2xl px-1 py-4 text-left transition-[background-color,scale,opacity] duration-200 hover:bg-boli-claro/60 motion-safe:active:scale-[0.985] disabled:hover:bg-transparent motion-safe:disabled:active:scale-100 ${
          atenuado ? 'opacity-60 saturate-50 hover:opacity-90 focus-visible:opacity-100' : ''
        }`}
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
          {dieta && <EtiquetaDieta dieta={dieta} coincide={!atenuado} />}
        </span>
        {!agotado && <Mas className="self-center" />}
      </button>
    </li>
  )
}

function EtiquetaDieta({ dieta, coincide }) {
  const { t } = useIdioma()
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-sm font-semibold ${coincide ? 'bg-boli-claro text-boli' : 'border border-linea text-tinta-suave'}`}>
      {coincide ? t.coincideDieta(t[dieta]) : t.sinMarcaDieta(t[dieta])}
    </span>
  )
}

const Mas = ({ className = '' }) => (
  <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-full bg-sol transition-[background-color,scale] group-hover:bg-sol-fuerte motion-safe:group-hover:scale-110 ${className}`}>
    <Plus className="size-5" />
  </span>
)

// El primer plato de la carta, en grande: entra rodando sobre un disco amarillo. Con dieta elegida, solo si coincide.
function PlatoDestacado({ plato, misAlergias, alergenos, dieta, alElegir }) {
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
          {dieta && <EtiquetaDieta dieta={dieta} coincide />}
          <span className="inline-flex min-h-12 items-center gap-2 rounded-full bg-sol px-6 text-lg font-bold tabular-nums transition-colors group-hover:bg-sol-fuerte">
            <Plus aria-hidden="true" className="size-5" />{euros(plato.precio_centimos)}
          </span>
        </span>
      </button>
    </li>
  )
}

// Aviso de dieta elegida: cuenta los platos que coinciden y explica qué significa el atenuado.
function AvisoDieta({ platos, dieta }) {
  const { t } = useIdioma()
  const marcados = platos.filter((p) => coincideConDieta(p, dieta)).length
  return (
    <section
      aria-label={t.dietaCarta(t[dieta])}
      className="mx-3 mt-4 flex items-start gap-3 rounded-2xl bg-boli-claro p-4 md:mx-0"
    >
      <DietaIcono codigo={dieta} nombre={t[dieta]} tamano="sm" decorativo className="mt-0.5" />
      <div className="min-w-0 space-y-1">
        <p className="font-bold">
          {t.dietaCarta(t[dieta])}
          <span className="ml-2 text-sm font-semibold text-tinta-suave tabular-nums">
            {t.dietaCartaCuenta(marcados, platos.length, t[dieta])}
          </span>
        </p>
        <p className="text-sm text-tinta-suave">{t.dietaCartaAviso(t[dieta])}</p>
      </div>
    </section>
  )
}

export default function ListaPlatos({ carta, misAlergias, dieta = null, alElegir }) {
  const { tr } = useIdioma()
  const primero = carta.platos.find((p) => esFoto(p.imagen) && !p.agotado)
  const destacado = primero && (!dieta || coincideConDieta(primero, dieta)) ? primero.id : null
  const secciones = carta.categorias.map(({ id, nombre }) => {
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
            return <Plato key={plato.id} plato={plato} misAlergias={misAlergias} alergenos={carta.alergenos} dieta={dieta} alElegir={alElegir} />
          })}
        </ul>
      </section>
    )
  })
  return (
    <>
      {dieta && <AvisoDieta platos={carta.platos} dieta={dieta} />}
      {secciones}
    </>
  )
}
