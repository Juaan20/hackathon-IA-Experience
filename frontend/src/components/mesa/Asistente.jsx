import { useState } from 'react'
import { preguntarAsistente } from '../../api.js'
import { botonPrincipal, campo, etiquetaCambio } from '../../estilos.js'
import { mensajeDe } from '../../formato.js'
import { esPreguntaEnIngles, useIdioma } from '../../idioma.js'
import AvisoApp from '../AvisoApp.jsx'
import AvatarCocinero from './AvatarCocinero.jsx'

// Los ejemplos se construyen con platos reales de la carta (en español en los dos idiomas: el asistente lee las fichas en español).
function ejemplosDe(platos, alergenos) {
  const revisados = platos.filter((p) => p.ficha_revisada)
  const conAlergeno = revisados.find((p) => p.alergenos?.length)
  const primero = conAlergeno ?? revisados[0] ?? platos[0]
  const sinRevisar = platos.find((p) => !p.ficha_revisada && p.id !== primero?.id)
  const segundo = sinRevisar ?? revisados.find((p) => p.id !== primero?.id) ?? platos.find((p) => p.id !== primero?.id)
  const nombreAlergeno = (codigo) => alergenos.find((a) => a.codigo === codigo)?.nombre ?? codigo
  const ejemplos = []
  if (primero) ejemplos.push(`¿Lleva ${nombreAlergeno(primero.alergenos?.[0] ?? 'leche')} el plato ${primero.nombre}?`)
  if (segundo) ejemplos.push(`¿Lleva leche el plato ${segundo.nombre}?`)
  ejemplos.push('¿Qué platos llevan sésamo?')
  return ejemplos
}

// Como components/Preguntas.jsx, con los textos traducidos (F35).
export default function Asistente({ sinIA = false, platos = [], alergenos = [] }) {
  const { t, respuestaAsistente } = useIdioma()
  const ejemplos = ejemplosDe(platos, alergenos)
  const [pregunta, setPregunta] = useState('')
  const [respuesta, setRespuesta] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [enIngles, setEnIngles] = useState(false)

  async function preguntar(texto) {
    if (cargando || !texto.trim()) return
    setPregunta(texto)
    setEnIngles(esPreguntaEnIngles(texto))
    setCargando(true)
    setRespuesta(null)
    setError(null)
    try {
      setRespuesta(await preguntarAsistente({ pregunta: texto.trim(), sin_ia: sinIA }))
    } catch (fallo) {
      setError(mensajeDe(fallo, t.errorConsulta))
    } finally {
      setCargando(false)
    }
  }

  return (
    <section id="asistente" aria-labelledby="titulo-asistente" className="mx-3 mt-8 scroll-mt-36 rounded-2xl bg-papel p-4 md:mx-0">
      <div className="flex items-center gap-3">
        <AvatarCocinero estado={cargando ? 'pensando' : respuesta ? 'responde' : 'reposo'} />
        <div className="min-w-0">
          <h2 id="titulo-asistente" className="titular text-titulo">{t.asistenteTitulo}</h2>
          {t.respuestasEnEspanol && <p className="mt-1 text-tinta-suave">{t.respuestasEnEspanol}</p>}
        </div>
      </div>
      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          preguntar(pregunta)
        }}
      >
        <label htmlFor="pregunta" className="block font-semibold">{t.tuPregunta}</label>
        <input id="pregunta" required maxLength={300} value={pregunta} onChange={(e) => setPregunta(e.target.value)} className={campo} />
        <button disabled={cargando} className={botonPrincipal}>{t.preguntar}</button>
      </form>
      <div aria-live="polite" className="mt-3 empty:hidden">
        {cargando && <p className="h-14 rounded-lg bg-linea motion-safe:animate-pulse"><span className="sr-only">{t.consultando}</span></p>}
        {respuesta && (
          <div className="rounded-lg border-2 border-control p-3">
            <p className="text-lg font-bold leading-snug">{respuestaAsistente(respuesta, platos, alergenos, enIngles ? 'en' : undefined)}</p>
            <p className={`mt-2 ${etiquetaCambio}`}>{respuesta.modo === 'ia' ? t.conIA : t.sinIA}</p>
          </div>
        )}
        {error && <AvisoApp>{error}</AvisoApp>}
      </div>
      <p className="mt-4 font-semibold">{t.ejemplos}</p>
      <ul className="mt-1 space-y-2">
        {ejemplos.map((ejemplo) => (
          <li key={ejemplo}>
            <button
              type="button"
              lang="es"
              disabled={cargando}
              onClick={() => preguntar(ejemplo)}
              className="min-h-11 w-full rounded-lg border-2 border-control px-3 py-2 text-left transition-colors hover:bg-boli-claro disabled:text-tinta-suave"
            >
              {ejemplo}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
