import { preguntarAsistente } from '../../api.js'
import Preguntas from '../Preguntas.jsx'

const EJEMPLOS = ['¿El arroz meloso de setas lleva marisco?', '¿La tarta del día lleva frutos secos?', '¿Qué platos llevan sésamo?']

export default function Asistente({ sinIA = false }) {
  return (
    <Preguntas
      id="asistente"
      titulo="Pregunta por un alérgeno"
      ejemplos={EJEMPLOS}
      textoCarga="Consultando la ficha"
      preguntar={preguntarAsistente}
      sinIA={sinIA}
      className="mx-3 mt-6 scroll-mt-16"
    />
  )
}
