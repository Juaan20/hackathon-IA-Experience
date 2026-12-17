import { useState } from 'react'
import { BellRing, Receipt } from 'lucide-react'
import { leerPedidoMesa, llamar } from '../../api.js'
import { botonPrincipal, botonSecundario } from '../../estilos.js'
import { euros, hora, mensajeDe } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import { useConsulta } from '../../usarConsulta.js'
import AvisoApp from '../AvisoApp.jsx'
import HojaCliente from './HojaCliente.jsx'

const BOTONES = [['camarero', 'llamarCamarero', BellRing, botonPrincipal], ['cuenta', 'pedirCuenta', Receipt, botonSecundario]]

// F34: lo pedido hoy por toda la mesa (de todos los móviles, sin notas) y las llamadas al camarero.
export default function HojaLaMesa({ mesa, alCerrar }) {
  const { t, tr } = useIdioma()
  const { datos, sinConexion, escribir } = useConsulta(() => leerPedidoMesa(mesa), 4000)
  const [enviando, setEnviando] = useState(null)
  const [error, setError] = useState(null)

  async function avisar(tipo) {
    setEnviando(tipo)
    setError(null)
    try {
      const llamada = await llamar(mesa, tipo)
      escribir((previos) => previos && {
        ...previos,
        llamadas: [...(previos.llamadas ?? []).filter((l) => l.tipo !== tipo), { tipo, creada_en: llamada.creada_en }],
      })
    } catch (fallo) {
      setError(mensajeDe(fallo, t.errorLlamar))
    } finally {
      setEnviando(null)
    }
  }

  const pendiente = (tipo) => datos?.llamadas?.find((l) => l.tipo === tipo)
  // La línea «Menú del día» lleva el precio; sus platos van a 0 € debajo.
  const delMenu = (l) => l.menu_dia && !(l.importe_centimos > 0)

  return (
    <HojaCliente titulo={t.laMesa} alCerrar={alCerrar}>
      <p className="text-tinta-suave">{t.laMesaAyuda}</p>
      {sinConexion && <div className="mt-3"><AvisoApp rol="status">{t.sinConexion}</AvisoApp></div>}

      {!datos ? (
        <div role="status" aria-label={t.cargandoMesa} className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-8 rounded-lg bg-linea motion-safe:animate-pulse" />)}
        </div>
      ) : datos.lineas.length === 0 ? (
        <p className="px-4 py-8 text-center text-tinta-suave">{t.mesaVacia}</p>
      ) : (
        <div className="hoja mt-4 rounded-t-xl border-2 border-b-0 border-linea px-3 pt-3">
          <ul className="space-y-1.5">
            {datos.lineas.map((l, i) => (
              <li key={i} className={`flex justify-between gap-3 ${delMenu(l) ? 'pl-5 text-tinta-suave' : ''}`}>
                <span className="min-w-0">
                  {delMenu(l) ? tr(l.nombre) : `${l.cantidad} × ${l.menu_dia ? t.menuDia : tr(l.nombre)}`}
                </span>
                {!delMenu(l) && <span className="shrink-0 font-semibold tabular-nums">{euros(l.importe_centimos)}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t-2 border-dashed border-linea pt-3 text-xl font-bold tabular-nums">
            <span>{t.total}</span>
            <span>{euros(datos.total_centimos)}</span>
          </p>
        </div>
      )}

      <div className="sticky bottom-0 space-y-2 bg-papel py-3">
        {error && <AvisoApp>{error}</AvisoApp>}
        <div aria-live="polite" className="space-y-2">
          {BOTONES.map(([tipo, texto, Icono, clase]) => {
            const llamada = pendiente(tipo)
            return llamada ? (
              <p key={tipo} className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-boli-claro px-4 text-lg font-bold text-boli">
                <Icono className="size-5 shrink-0" aria-hidden="true" />
                <span>{t[texto]} · {t.avisado(hora(llamada.creada_en))}</span>
              </p>
            ) : (
              <button
                key={tipo}
                type="button"
                disabled={enviando !== null || !datos}
                onClick={() => avisar(tipo)}
                className={`${clase} inline-flex items-center justify-center gap-2`}
              >
                <Icono className="size-5 shrink-0" aria-hidden="true" />
                {t[texto]}
              </button>
            )
          })}
        </div>
      </div>
    </HojaCliente>
  )
}
