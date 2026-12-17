import { useLocation } from 'react-router'
import { leerPanel } from '../api.js'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import PuertaDueno from '../components/dueno/PuertaDueno.jsx'
import AhoraMismo from '../components/panel/AhoraMismo.jsx'
import Categorias from '../components/panel/Categorias.jsx'
import Chatbot from '../components/panel/Chatbot.jsx'
import Correos from '../components/panel/Correos.jsx'
import GraficoSemana from '../components/panel/GraficoSemana.jsx'
import GraficoTendencia from '../components/panel/GraficoTendencia.jsx'
import Hoy from '../components/panel/Hoy.jsx'
import Prevision from '../components/panel/Prevision.jsx'
import QuedaPoco from '../components/panel/QuedaPoco.jsx'
import Rentabilidad from '../components/panel/Rentabilidad.jsx'
import { etiquetaCambio } from '../estilos.js'
import { useConsulta } from '../usarConsulta.js'

// Etapa 5 (decisión 16): el panel es del dueño y se abre con su sesión.
export default function Panel() {
  const sinIA = new URLSearchParams(useLocation().search).get('ia') === 'no'
  return (
    <PuertaDueno>
      {(cuenta) => (
        <MenuDueno cuenta={cuenta}>
          <title>{`Panel - ${cuenta.restaurante.nombre}`}</title>
          <Contenido sinIA={sinIA} rid={cuenta.restaurante.id} puedeEnviar={cuenta.correo_envio} />
        </MenuDueno>
      )}
    </PuertaDueno>
  )
}

// Una sola consulta cada 3 s para «Ahora mismo» (F36), las cifras de hoy y las gráficas; la rentabilidad tiene sus propios filtros.
function Contenido({ sinIA, rid, puedeEnviar = false }) {
  const { datos, sinConexion } = useConsulta(() => leerPanel(), 3000)
  const tendencia = datos?.tendencia
  return (
    <main className="mx-auto max-w-6xl space-y-4 px-3 py-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="titular text-4xl">Panel</h1>
        {sinIA && <p className={etiquetaCambio}>Modo sin IA</p>}
      </div>
      <AhoraMismo hoy={datos?.hoy} rid={rid} />
      <QuedaPoco platos={datos?.vendido_hoy} />
      <Hoy hoy={datos?.hoy} tendencia={tendencia} sinConexion={sinConexion} />
      {tendencia && (
        <>
          <div className="grid gap-4 lg:grid-cols-[3fr_2fr] *:min-w-0">
            <GraficoTendencia dias={tendencia.dias} />
            <GraficoSemana dias={tendencia.dias} />
          </div>
          <Categorias categorias={tendencia.categorias} />
        </>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <Rentabilidad />
        <div className="grid gap-4">
          <Chatbot sinIA={sinIA} />
          <Prevision />
          <Correos puedeEnviar={puedeEnviar} />
        </div>
      </div>
    </main>
  )
}
