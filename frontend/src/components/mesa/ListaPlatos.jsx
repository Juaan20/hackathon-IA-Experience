import { euros } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import DietaIcono from '../DietaIcono.jsx'
import ImagenPlato from '../ImagenPlato.jsx'
import { AvisoPlato, Pictogramas } from './AlergiasPlato.jsx'

// Un plato coincide con la dieta solo si la ficha está revisada y lo marca como vegano o vegetariano.
const coincideConDieta = (plato, dieta) => Boolean(plato.ficha_revisada) && (dieta === 'vegano' ? Boolean(plato.vegano) : Boolean(plato.vegetariano))

function FilaPlato({ plato, misAlergias, alergenos, dieta, alElegir }) {
  const { t, tr } = useIdioma()
  const agotado = Boolean(plato.agotado)
  const atenuado = Boolean(dieta) && !coincideConDieta(plato, dieta)
  const coincide = Boolean(dieta) && !atenuado
  return (
    <li>
      <button
        type="button"
        disabled={agotado}
        onClick={() => alElegir(plato)}
        className={`carta-plato group flex w-full items-start gap-4 rounded-2xl bg-papel p-3 text-left shadow-[0_1px_2px_rgb(22_33_61/0.06),0_10px_24px_-18px_rgb(22_33_61/0.45)] ring-1 ring-linea/50 transition-[background-color,box-shadow,translate,scale,opacity] duration-200 hover:bg-boli-claro/40 hover:shadow-[0_2px_4px_rgb(22_33_61/0.06),0_18px_34px_-18px_rgb(31_63_191/0.45)] hover:ring-boli/30 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.985] disabled:shadow-none disabled:hover:bg-papel disabled:hover:ring-linea/50 motion-safe:disabled:hover:translate-y-0 motion-safe:disabled:active:scale-100 ${
          atenuado ? 'opacity-60 saturate-50 hover:opacity-90 focus-visible:opacity-100' : ''
        }`}
      >
        <ImagenPlato imagen={plato.imagen} className="size-22 transition-transform duration-300 motion-safe:group-hover:-rotate-3 motion-safe:group-hover:scale-105" agotado={agotado} />
        <span className="min-w-0 flex-1 space-y-1.5 py-0.5">
          <span className="flex items-baseline justify-between gap-3">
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
          {dieta && (
            <span className={`inline-flex min-h-7 items-center rounded-md px-2 text-sm font-semibold ${coincide ? 'bg-boli-claro text-boli' : 'bg-barra text-tinta-suave'}`}>
              {coincide ? t.coincideDieta(t[dieta]) : t.sinMarcaDieta(t[dieta])}
            </span>
          )}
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
      className="mx-3 mt-4 flex items-start gap-3 rounded-xl border-2 border-boli/40 bg-boli-claro/60 p-3 md:mx-0"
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
  return (
    <>
      {dieta && <AvisoDieta platos={carta.platos} dieta={dieta} />}
      {carta.categorias.map(({ id, nombre }) => {
        const platos = carta.platos.filter((p) => p.categoria_id === id)
        if (!platos.length) return null
        return (
          <section key={id} id={`categoria-${id}`} data-categoria={id} aria-labelledby={`titulo-${id}`} className="scroll-mt-36 px-3 pt-6 md:px-0">
            <h2 id={`titulo-${id}`} className="titular flex items-center gap-3 px-1 text-titulo">
              {tr(nombre)}
              <span aria-hidden="true" className="h-0.5 flex-1 rounded-full bg-linear-to-r from-linea to-transparent" />
            </h2>
            <ul className="mt-3 space-y-2.5 md:space-y-0">
              {platos.map((plato) => (
                <FilaPlato key={plato.id} plato={plato} misAlergias={misAlergias} alergenos={carta.alergenos} dieta={dieta} alElegir={alElegir} />
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}
