import { useState } from 'react'
import { botonPrincipal, campo, etiquetaCambio } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import AvatarJefe from './AvatarJefe.jsx'
import AvisoApp from './AvisoApp.jsx'

// Pregunta libre con ejemplos: la comparten el asistente de la mesa y el chatbot del panel.
export default function Preguntas({ id, titulo, ejemplos, textoCarga, preguntar: consultar, sinIA, renderDetalle = null, className = '' }) {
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
      setRespuesta(await consultar({ pregunta: texto.trim(), sin_ia: sinIA }))
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido consultar. Inténtalo de nuevo.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <section id={id} aria-labelledby={`titulo-${id}`} className={`rounded-lg bg-papel p-4 ${className}`}>
      <h2 id={`titulo-${id}`} className="titular flex items-center gap-3 text-titulo">
        <AvatarJefe className="size-14" />
        {titulo}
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
        {cargando && <p className="h-14 rounded-lg bg-linea motion-safe:animate-pulse"><span className="sr-only">{textoCarga}</span></p>}
        {respuesta && (
          <div className="flex items-start gap-3 rounded-lg border-2 border-control p-3">
            <AvatarJefe className="size-10" />
            <div className="min-w-0">
              <p className="text-lg font-bold leading-snug">{respuesta.respuesta}</p>
              {renderDetalle?.(respuesta)}
              <p className={`mt-2 ${etiquetaCambio}`}>{respuesta.modo === 'ia' ? 'Con IA' : 'Sin IA'}</p>
            </div>
          </div>
        )}
        {error && <AvisoApp>{error}</AvisoApp>}
      </div>
      <p className="mt-4 font-semibold">Ejemplos</p>
      <ul className="mt-1 space-y-2">
        {ejemplos.map((ejemplo) => (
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
