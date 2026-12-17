import { Salad, TriangleAlert, Users } from 'lucide-react'
import { colorDeMarca, etiquetaCambio } from '../../estilos.js'
import { IDIOMAS, useIdioma } from '../../idioma.js'
import BotonTema from '../BotonTema.jsx'

const botonBanda = 'inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-bold text-tinta transition-[background-color,translate] hover:bg-boli-claro motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-px disabled:opacity-70 motion-safe:disabled:hover:translate-y-0'

function SelectorIdioma() {
  const { idioma, cambiar, t } = useIdioma()
  return (
    <div role="group" aria-label={t.idioma} className="flex rounded-full bg-black/35 p-1">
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
// `foto`: la de un plato del local, de fondo y teñida con su color. Sin fotos, se queda el color liso.
export default function Cabecera({ restaurante, marca, foto, mesa, sinIA, misAlergias, alergenos, dieta, ocupado, alAbrirAlergias, alAbrirDieta, alAbrirMesa }) {
  const { t, tr } = useIdioma()
  const fondo = colorDeMarca(marca?.color)
  return (
    <header className="marca relative isolate overflow-hidden rounded-b-[2rem] text-white" style={{ backgroundColor: fondo, '--marca': fondo }}>
      {foto && <div className="marca-foto" aria-hidden="true"><img src={foto} alt="" /></div>}
      <div className="relative px-4 pt-4 pb-7">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex min-h-8 items-center rounded-full bg-black/35 px-3 font-bold tabular-nums">{t.mesa(mesa)}</p>
          <div className="flex items-center gap-2">
            <BotonTema oscuroTexto={t.modoOscuro} claroTexto={t.modoClaro} className="bg-black/35 text-white hover:bg-black/55" />
            <SelectorIdioma />
          </div>
        </div>
        <div className="mt-14 flex items-center gap-4 md:mt-8">
          {marca?.logo ? (
            <img
              src={marca.logo}
              alt=""
              className="marca-inicial size-16 shrink-0 rounded-full bg-white object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="marca-inicial titular grid size-16 shrink-0 place-items-center rounded-full bg-white text-4xl"
              style={{ color: fondo }}
            >
              {restaurante.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="titular text-[clamp(1.75rem,8vw,2.75rem)] leading-none wrap-break-word">{restaurante}</p>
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
