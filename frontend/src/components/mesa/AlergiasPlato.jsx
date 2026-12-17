import { Check, CircleHelp, TriangleAlert } from 'lucide-react'
import { etiquetaAlergia } from '../../estilos.js'
import { useIdioma } from '../../idioma.js'
import AlergenoIcono from '../AlergenoIcono.jsx'
import DietaIcono from '../DietaIcono.jsx'

// F26 y F27: lo que la ficha de un plato dice sobre las alergias de la mesa.
// El front solo compara la ficha con «Mis alergias» para orientar; el análisis de verdad lo hace la API al revisar.
// Regla N13: nunca se dice que un plato no tiene riesgo; como mucho, que la ficha no indica tus alérgenos.

const etiquetaLlena = 'inline-flex min-h-8 items-center gap-1.5 rounded-md bg-alergia px-2.5 font-bold text-white'
const neutra = 'inline-flex min-h-8 items-center gap-1.5 font-semibold text-tinta-suave'

function choquesDe(plato, misAlergias) {
  const contiene = plato.alergenos.filter((c) => misAlergias.includes(c))
  const trazas = plato.trazas.filter((c) => misAlergias.includes(c) && !contiene.includes(c))
  return { contiene, trazas }
}

// Una o dos frases cortas. Sin alergias marcadas solo se avisa si la ficha no consta.
export function AvisoPlato({ plato, misAlergias, alergenos }) {
  const { t, nombres, unir } = useIdioma()
  if (!plato.ficha_revisada) {
    return (
      <span className={misAlergias.length ? etiquetaAlergia : neutra}>
        <CircleHelp className="size-4 shrink-0" aria-hidden="true" />
        {t.noConsta}
      </span>
    )
  }
  if (!misAlergias.length) return null
  const { contiene, trazas } = choquesDe(plato, misAlergias)
  if (!contiene.length && !trazas.length) {
    return (
      <span className={neutra}>
        <Check className="size-4 shrink-0" aria-hidden="true" />
        {t.noIndicaTus}
      </span>
    )
  }
  return (
    <span className="flex flex-wrap gap-1.5">
      {contiene.length > 0 && (
        <span className={etiquetaLlena}>
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {t.contiene(unir(nombres(contiene, alergenos)))}
        </span>
      )}
      {trazas.length > 0 && (
        <span className={etiquetaAlergia}>
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {t.puedeContener(unir(nombres(trazas, alergenos)))}
        </span>
      )}
    </span>
  )
}

// Pictogramas de la ficha. Los que chocan con «Mis alergias» van rodeados en rojo.
// Con la ficha sin revisar no se enseñan: no se sabe si están todos.
export function Pictogramas({ plato, misAlergias, alergenos, tamano = 'sm' }) {
  const { t, nombres } = useIdioma()
  const dieta = plato.vegano ? 'vegano' : plato.vegetariano ? 'vegetariano' : null
  if (!plato.ficha_revisada || (!plato.alergenos.length && !plato.trazas.length && !dieta)) return null
  const resalte = (c) => (misAlergias.includes(c) ? 'ring-2 ring-alergia ring-offset-2 ring-offset-papel' : '')
  const icono = (c, nombre) => <AlergenoIcono key={c} codigo={c} nombre={nombre} tamano={tamano} className={resalte(c)} />
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {dieta && <DietaIcono codigo={dieta} nombre={t[dieta]} tamano={tamano} className={resalte(dieta)} />}
      {plato.alergenos.map((c) => icono(c, nombres([c], alergenos)[0]))}
      {plato.trazas.length > 0 && (
        <>
          <span className={`text-sm font-semibold text-tinta-suave ${plato.alergenos.length ? 'ml-1.5' : ''}`}>{t.trazas}:</span>
          {plato.trazas.map((c) => icono(c, t.puedeContener(nombres([c], alergenos)[0])))}
        </>
      )}
    </span>
  )
}
