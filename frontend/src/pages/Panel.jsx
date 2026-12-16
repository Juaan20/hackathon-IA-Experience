import { useLocation } from 'react-router'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import PuertaDueno from '../components/dueno/PuertaDueno.jsx'
import Chatbot from '../components/panel/Chatbot.jsx'
import Correos from '../components/panel/Correos.jsx'
import Hoy from '../components/panel/Hoy.jsx'
import Prevision from '../components/panel/Prevision.jsx'
import Rentabilidad from '../components/panel/Rentabilidad.jsx'
import { etiquetaCambio } from '../estilos.js'

// Etapa 5 (decisión 16): el panel es del dueño y se abre con su sesión.
export default function Panel() {
  const sinIA = new URLSearchParams(useLocation().search).get('ia') === 'no'
  return (
    <PuertaDueno>
      {(cuenta) => (
        <>
          <MenuDueno cuenta={cuenta} />
          <title>{`Panel - ${cuenta.restaurante.nombre}`}</title>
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
                <Correos />
              </div>
            </div>
          </main>
        </>
      )}
    </PuertaDueno>
  )
}
