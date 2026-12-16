import { useLocation } from 'react-router'
import Chatbot from '../components/panel/Chatbot.jsx'
import Hoy from '../components/panel/Hoy.jsx'
import Prevision from '../components/panel/Prevision.jsx'
import Rentabilidad from '../components/panel/Rentabilidad.jsx'
import PuertaClave from '../components/PuertaClave.jsx'
import { etiquetaCambio } from '../estilos.js'

export default function Panel() {
  const sinIA = new URLSearchParams(useLocation().search).get('ia') === 'no'
  return (
    <PuertaClave>
      <title>Panel - La Comanda</title>
      <main className="mx-auto max-w-6xl space-y-4 px-3 py-4 sm:px-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="titular text-titulo">Panel</h1>
          {sinIA && <p className={etiquetaCambio}>Modo sin IA</p>}
        </div>
        <Hoy />
        <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
          <Rentabilidad />
          <div className="grid gap-4">
            <Chatbot sinIA={sinIA} />
            <Prevision />
          </div>
        </div>
      </main>
    </PuertaClave>
  )
}
