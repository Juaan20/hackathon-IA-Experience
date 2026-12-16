import { MessageCircleQuestion } from 'lucide-react'
import { euros, nombresDe } from '../../formato.js'

const CATEGORIAS = { entrantes: 'Entrantes', principales: 'Principales', postres: 'Postres', bebidas: 'Bebidas' }
const enlace = 'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border-2 border-control bg-papel px-3 font-semibold hover:bg-boli-claro'

function Alergenos({ plato, alergenos }) {
  if (!plato.ficha_revisada) return 'No consta, pregunta en cocina'
  // Con trazas pero ningún alérgeno no se dice "no indica ninguno": las trazas también cuentan.
  if (!plato.alergenos.length && !plato.trazas.length) return 'La ficha no indica ninguno de los 14'
  return (
    <>
      {plato.alergenos.length > 0 && <span className="block">Alérgenos: {nombresDe(plato.alergenos, alergenos).join(', ')}</span>}
      {plato.trazas.length > 0 && <span className="block">Posibles trazas: {nombresDe(plato.trazas, alergenos).join(', ')}</span>}
    </>
  )
}

export default function ListaPlatos({ carta, alElegir }) {
  return (
    <>
      <nav aria-label="Categorías" className="sticky top-0 z-10 flex gap-2 overflow-x-auto bg-barra px-4 py-2">
        <a href="#asistente" className={enlace}>
          <MessageCircleQuestion className="size-5" aria-hidden="true" />
          Preguntar
        </a>
        {Object.entries(CATEGORIAS).map(([id, nombre]) => (
          <a key={id} href={`#${id}`} className={enlace}>{nombre}</a>
        ))}
      </nav>
      {Object.entries(CATEGORIAS).map(([id, nombre]) => (
        <section key={id} id={id} aria-labelledby={`titulo-${id}`} className="scroll-mt-16 px-3 pt-4">
          <h2 id={`titulo-${id}`} className="titular px-1 text-titulo">{nombre}</h2>
          <ul className="mt-2 space-y-2">
            {carta.platos.filter((p) => p.categoria === id).map((plato) => (
              <li key={plato.id}>
                <button
                  type="button"
                  onClick={() => alElegir(plato)}
                  className="flex w-full items-center gap-3 rounded-lg bg-papel p-3 text-left hover:bg-boli-claro"
                >
                  <img src={`/platos/${plato.id}.svg`} alt="" width="64" height="64" loading="lazy" className="size-16 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-3 text-lg leading-tight">
                      <span className="min-w-0 font-bold">{plato.nombre}</span>
                      <span className="shrink-0 font-semibold tabular-nums">{euros(plato.precio_centimos)}</span>
                    </span>
                    <span className="mt-1 block leading-snug text-tinta-suave">
                      <Alergenos plato={plato} alergenos={carta.alergenos} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
