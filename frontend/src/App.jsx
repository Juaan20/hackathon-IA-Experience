import { Link, Route, Routes } from 'react-router'
import { USAR_MOCK } from './api.js'
import Ajustes from './pages/Ajustes.jsx'
import Cocina from './pages/Cocina.jsx'
import EditorCarta from './pages/EditorCarta.jsx'
import Entrar from './pages/Entrar.jsx'
import Inicio from './pages/Inicio.jsx'
import Mesa from './pages/Mesa.jsx'
import Panel from './pages/Panel.jsx'

export default function App() {
  return (
    <>
      {USAR_MOCK && <p className="py-1 text-center text-sm text-tinta-suave print:hidden">Datos de prueba</p>}
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/mesa/:n" element={<Mesa />} />
        <Route path="/cocina" element={<Cocina />} />
        <Route path="/panel" element={<Panel />} />
        <Route path="/r/:rid/mesa/:n" element={<Mesa />} />
        <Route path="/r/:rid/cocina" element={<Cocina />} />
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
