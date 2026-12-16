import { useState } from 'react'
import { MessageCircleQuestion } from 'lucide-react'
import { preguntarAsistente } from '../../api.js'
import { botonPrincipal, campo, etiquetaCambio } from '../../estilos.js'
import { mensajeDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'

const EJEMPLOS = ['¿El arroz meloso de setas lleva marisco?', '¿La tarta del día lleva frutos secos?', '¿Qué platos llevan sésamo?']

export default function Asistente({ sinIA = false }) {
  const [pregunta, setPregunta] = useState('')
  const [respuesta, setRespuesta] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  async function preguntar(texto) {
    if (cargando || !texto.trim()) return
    setPregunta(texto)
    setCargando(true)
    setRespuesta(null)
    setError(null)
    try {
      setRespuesta(await preguntarAsistente({ pregunta: texto.trim(), sin_ia: sinIA }))
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido consultar. Inténtalo de nuevo.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <section id="asistente" aria-labelledby="titulo-asistente" className="mx-3 mt-6 scroll-mt-16 rounded-lg bg-papel p-4">
      <h2 id="titulo-asistente" className="titular flex items-center gap-2 text-titulo">
        <MessageCircleQuestion className="size-7 shrink-0" aria-hidden="true" />
        Pregunta por un alérgeno
      </h2>
      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          preguntar(pregunta)
        }}
      >
        <label htmlFor="pregunta" className="block font-semibold">Tu pregunta</label>
        <input id="pregunta" required maxLength={300} value={pregunta} onChange={(e) => setPregunta(e.target.value)} className={campo} />
        <button disabled={cargando} className={botonPrincipal}>Preguntar</button>
      </form>
      <div aria-live="polite" className="mt-3 empty:hidden">
        {cargando && <p className="h-14 rounded-lg bg-linea motion-safe:animate-pulse"><span className="sr-only">Consultando la ficha</span></p>}
        {respuesta && (
          <div className="rounded-lg border-2 border-control p-3">
            <p className="text-lg font-bold leading-snug">{respuesta.respuesta}</p>
            <p className={`mt-2 ${etiquetaCambio}`}>{respuesta.modo === 'ia' ? 'Con IA' : 'Sin IA'}</p>
          </div>
        )}
        {error && <AvisoApp>{error}</AvisoApp>}
      </div>
      <p className="mt-4 font-semibold">Ejemplos</p>
      <ul className="mt-1 space-y-2">
        {EJEMPLOS.map((ejemplo) => (
          <li key={ejemplo}>
            <button
              type="button"
              disabled={cargando}
              onClick={() => preguntar(ejemplo)}
              className="min-h-11 w-full rounded-lg border-2 border-control px-3 py-2 text-left hover:bg-boli-claro disabled:text-tinta-suave"
            >
              {ejemplo}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
