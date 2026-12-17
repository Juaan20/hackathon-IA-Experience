import { preguntarChat } from '../../api.js'
import Preguntas from '../Preguntas.jsx'

const EJEMPLOS = [
  '¿Qué producto me sale más rentable el martes?',
  '¿Qué platos se venden más?',
  '¿Qué deja más margen por unidad?',
  '¿Cómo va hoy?',
  '¿Qué preparo mañana?',
]

// Debajo de la respuesta: con qué filtros y cifras se ha calculado, tal como lo devuelve la API.
function Detalle({ respuesta }) {
  const contexto = respuesta.contexto ?? []
  const detalle = respuesta.detalle ?? []
  if (!contexto.length && !detalle.length) return null
  return (
    <div className="mt-3 border-t border-linea pt-2">
      <p className="text-sm font-semibold text-tinta-suave">Cómo se ha calculado</p>
      {contexto.length > 0 && (
        <ul aria-label="Filtros de la consulta" className="mt-1 flex flex-wrap gap-1.5">
          {contexto.map((texto, i) => (
            <li key={`${texto}-${i}`} className="inline-flex min-h-7 items-center rounded-full bg-barra px-2.5 text-sm font-semibold text-tinta">
              {texto}
            </li>
          ))}
        </ul>
      )}
      {detalle.length > 0 && (
        <ul aria-label="Datos de la consulta" className="mt-2 space-y-1 text-sm">
          {detalle.map((fila) => (
            <li key={fila.nombre} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 wrap-break-word">{fila.nombre}</span>
              <span className="shrink-0 font-semibold tabular-nums">{fila.valor}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Chatbot({ sinIA = false }) {
  return (
    <Preguntas
      id="chatbot"
      titulo="Pregunta por tus ventas"
      ejemplos={EJEMPLOS}
      textoCarga="Consultando las ventas"
      preguntar={preguntarChat}
      renderDetalle={(respuesta) => <Detalle respuesta={respuesta} />}
      sinIA={sinIA}
    />
  )
}
