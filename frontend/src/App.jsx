import { Link, Navigate, Route, Routes, useParams } from 'react-router'
import { USAR_MOCK } from './api.js'
import Ajustes from './pages/Ajustes.jsx'
import Cocina from './pages/Cocina.jsx'
import EditorCarta from './pages/EditorCarta.jsx'
import Entrar from './pages/Entrar.jsx'
import Mesa from './pages/Mesa.jsx'
import Panel from './pages/Panel.jsx'
import Portada from './pages/Portada.jsx'
import Tpv from './pages/Tpv.jsx'

// Plan 17.4: la barra ya no es un puesto aparte; se lleva desde la pestaña Barra del TPV.
// Los enlaces antiguos de barra llevan al TPV del mismo restaurante.
function BarraAlTpv() {
  const { rid } = useParams()
  return <Navigate to={`/r/${rid}/tpv`} replace />
}

export default function App() {
  return (
    <>
      {USAR_MOCK && <p className="py-1 text-center text-sm text-tinta-suave print:hidden">Datos de prueba</p>}
      <Routes>
        <Route path="/" element={<Portada />} />
        <Route path="/mesa/:n" element={<Mesa />} />
        <Route path="/cocina" element={<Cocina />} />
        <Route path="/barra" element={<Navigate to="/tpv" replace />} />
        <Route path="/tpv" element={<Tpv />} />
        <Route path="/panel" element={<Panel />} />
        <Route path="/r/:rid/mesa/:n" element={<Mesa />} />
        <Route path="/r/:rid/cocina" element={<Cocina />} />
        <Route path="/r/:rid/barra" element={<BarraAlTpv />} />
        <Route path="/r/:rid/tpv" element={<Tpv />} />
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/registro" element={<Entrar nueva />} />
        <Route path="/dueno/carta" element={<EditorCarta />} />
        <Route path="/dueno/ajustes" element={<Ajustes />} />
        <Route
          path="*"
          element={
            <main className="px-6 py-12 text-center">
              <h1 className="titular text-titulo">Esta página no existe</h1>
              <Link to="/" className="mt-4 inline-block font-bold text-boli underline">Ir al inicio</Link>
            </main>
          }
        />
      </Routes>
    </>
  )
}
