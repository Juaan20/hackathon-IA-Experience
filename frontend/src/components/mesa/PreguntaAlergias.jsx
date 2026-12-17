import { TriangleAlert } from 'lucide-react'
import { botonPrincipal, botonSecundario } from '../../estilos.js'
import { useIdioma } from '../../idioma.js'
import AlergenoIcono from '../AlergenoIcono.jsx'
import { PICTOGRAMAS } from '../pictogramasAlergenos.js'

// F26: la primera vez que este móvil abre la mesa. Va dentro de la página, encima de la carta,
// y no como ventana emergente (docs/diseno.md, «Prohibido»): se puede contestar o seguir mirando.
export function PreguntaAlergias({ alNinguna, alMarcar }) {
  const { t } = useIdioma()
  return (
    <section aria-labelledby="pregunta-alergias" className="hoja entra mx-3 mt-4 rounded-t-2xl px-4 pt-5 md:mx-0 md:mt-0 md:rounded-2xl">
      <div aria-hidden="true" className="flex -space-x-1.5">
        {Object.keys(PICTOGRAMAS).slice(0, 6).map((c) => (
          <AlergenoIcono key={c} codigo={c} decorativo tamano="md" className="ring-2 ring-papel" />
        ))}
      </div>
      <h2 id="pregunta-alergias" className="titular mt-3 text-titulo">{t.preguntaInicial}</h2>
      <p className="mt-2 text-tinta-suave">{t.preguntaInicialTexto}</p>
      <div className="mt-4 grid gap-2 min-[26rem]:grid-cols-2">
        <button type="button" onClick={alMarcar} className={botonPrincipal}>{t.marcarAlergias}</button>
        <button type="button" onClick={alNinguna} className={botonSecundario}>{t.ningunaAlergia}</button>
      </div>
    </section>
  )
}

// Cinta fija arriba mientras haya alergias marcadas.
export function CintaAlergias({ misAlergias, alergenos, ocupado, alCambiar }) {
  const { t, nombres, unir } = useIdioma()
  return (
    <div className="flex items-center gap-2 border-b-2 border-alergia bg-alergia-claro px-3 py-1.5 text-alergia md:rounded-xl md:border-2">
      <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-tight font-bold">
        {t.cintaAlergias} <span className="font-semibold">{unir(nombres(misAlergias, alergenos))}</span>
      </p>
      <span className="flex shrink-0 -space-x-1" aria-hidden="true">
        {misAlergias.slice(0, 3).map((c) => <AlergenoIcono key={c} codigo={c} decorativo tamano="sm" className="ring-2 ring-alergia-claro" />)}
      </span>
      <button type="button" disabled={ocupado} onClick={alCambiar} className="min-h-11 shrink-0 rounded-lg px-2 font-bold underline underline-offset-2 hover:bg-papel disabled:opacity-60">
        {t.cambiar}
      </button>
    </div>
  )
}
