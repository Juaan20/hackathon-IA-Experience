import { Salad, TriangleAlert, Users } from 'lucide-react'
import { colorDeMarca, etiquetaCambio } from '../../estilos.js'
import { IDIOMAS, useIdioma } from '../../idioma.js'

const botonBanda = 'inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-bold text-tinta shadow-[0_6px_16px_-8px_rgb(0_0_0/0.6)] transition-[background-color,translate,box-shadow] hover:bg-boli-claro motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-px disabled:opacity-70 motion-safe:disabled:hover:translate-y-0'

function SelectorIdioma() {
  const { idioma, cambiar, t } = useIdioma()
  return (
    <div role="group" aria-label={t.idioma} className="flex rounded-full bg-black/20 p-1">
      {IDIOMAS.map(([codigo, corto, nombre]) => (
        <button
          key={codigo}
          type="button"
          lang={codigo}
          aria-pressed={idioma === codigo}
          title={nombre}
          onClick={() => cambiar(codigo)}
          className={`min-h-11 min-w-11 rounded-full px-2 text-sm font-bold transition-colors ${
            idioma === codigo ? 'bg-white text-tinta' : 'text-white hover:bg-white/15'
          }`}
        >
          {corto}
        </button>
      ))}
    </div>
  )
}

// F30: banda con el color del restaurante, inicial en círculo, nombre, lema y mesa.
export default function Cabecera({ restaurante, marca, mesa, sinIA, misAlergias, alergenos, dieta, ocupado, alAbrirAlergias, alAbrirDieta, alAbrirMesa }) {
  const { t, tr } = useIdioma()
  const fondo = colorDeMarca(marca?.color)
  return (
    <header className="marca marca-cabecera relative isolate overflow-hidden rounded-b-[2rem] text-white" style={{ backgroundColor: fondo }}>
      <div className="relative px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex min-h-8 items-center rounded-full bg-black/20 px-3 font-bold tabular-nums">{t.mesa(mesa)}</p>
          <SelectorIdioma />
        </div>
        <div className="mt-4 flex items-center gap-4">
          {marca?.logo ? (
            <img
              src={marca.logo}
              alt=""
              className="marca-inicial size-16 shrink-0 rounded-full bg-white object-cover shadow-[0_10px_24px_-8px_rgb(0_0_0/0.55)] ring-4 ring-white/25"
            />
          ) : (
            <span
              aria-hidden="true"
              className="marca-inicial titular grid size-16 shrink-0 place-items-center rounded-full bg-white text-4xl shadow-[0_10px_24px_-8px_rgb(0_0_0/0.55)] ring-4 ring-white/25"
              style={{ color: fondo }}
            >
              {restaurante.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="titular text-4xl leading-none wrap-break-word drop-shadow-[0_2px_8px_rgb(0_0_0/0.25)] sm:text-5xl">{restaurante}</p>
            {marca?.lema && <p className="mt-1.5 leading-snug text-white">{tr(marca.lema)}</p>}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" disabled={!alergenos || ocupado} onClick={alAbrirAlergias} className={botonBanda}>
            <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
            {t.misAlergias(misAlergias.length)}
          </button>
          <button type="button" disabled={!alergenos || ocupado} onClick={alAbrirDieta} className={botonBanda}>
            <Salad className="size-5 shrink-0" aria-hidden="true" />
            {dieta ? `${t.dieta}: ${t[dieta]}` : t.dieta}
          </button>
          <button type="button" onClick={alAbrirMesa} className={botonBanda}>
            <Users className="size-5 shrink-0" aria-hidden="true" />
            {t.laMesa}
          </button>
          {sinIA && <span className={etiquetaCambio}>{t.modoSinIA}</span>}
        </div>
      </div>
    </header>
  )
}
