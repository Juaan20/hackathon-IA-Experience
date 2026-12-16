import { preguntarChat } from '../../api.js'
import Preguntas from '../Preguntas.jsx'

const EJEMPLOS = ['¿Qué producto me sale más rentable el martes?', '¿Qué platos se venden más?', '¿Qué deja más margen por unidad?']

export default function Chatbot({ sinIA = false }) {
  return (
    <Preguntas
      id="chatbot"
      titulo="Pregunta por tus ventas"
      ejemplos={EJEMPLOS}
      textoCarga="Consultando las ventas"
      preguntar={preguntarChat}
      sinIA={sinIA}
    />
  )
}
