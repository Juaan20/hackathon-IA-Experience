import { useParams } from 'react-router'
import { fijarRestaurante } from '../api.js'
import Tablero from '../components/cocina/Tablero.jsx'
import PuertaClave from '../components/PuertaClave.jsx'

export default function Cocina() {
  const { rid } = useParams()
  fijarRestaurante(rid) // /r/:rid/cocina: el enlace de cocina que da el dueño
  return (
    <PuertaClave estacion="cocina">
      <Tablero estacion="cocina" />
    </PuertaClave>
  )
}
