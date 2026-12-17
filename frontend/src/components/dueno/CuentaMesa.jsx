import { Banknote, CircleCheck, CreditCard, Printer, ReceiptText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { botonSecundario } from '../../estilos.js'
import { euros, hora, mensajeDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'

const METODO = { efectivo: 'en efectivo', tarjeta: 'con tarjeta' }

// F33: los platos de un menú del día van a 0 €: se enseñan como incluidos, no como «0,00 €».
// (La línea «Menú del día» también lleva `menu_dia`, pero con su precio: por eso se mira el precio.)
const deMenu = (linea) => linea.precio_centimos === 0
const INCLUIDO = 'incluido en el menú'

const botonCobro = 'inline-flex min-h-16 items-center justify-center gap-2 rounded-lg px-4 text-xl font-bold transition active:translate-y-px disabled:opacity-50'

// F25 y etapa 9: ticket de una mesa dentro del TPV (no es una hoja modal). Líneas, base, IVA y total;
// se cobra en efectivo (verde) o con tarjeta (azul) y después se imprime el ticket resumen.
// Etapa 10: al cobrar, la sesión de la mesa se cierra en el servidor y los móviles de los clientes dejan de poder pedir.
// `leer(mesa)` y `cobrar(mesa, metodo)` son las llamadas a la API; `version` (el total de la sala) vuelve a leer
// la cuenta si llega otra ronda. `arriba`: las llamadas de la mesa.
export default function CuentaMesa({ mesa, restaurante, version, leer, cobrar, alCobrar, arriba = null }) {
  const [cuenta, setCuenta] = useState(null)
  const [cobro, setCobro] = useState(null)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    let vigente = true
    leer(mesa).then(
      (leida) => {
        if (!vigente) return
        setCuenta(leida)
        setError(null)
      },
      (fallo) => vigente && setError(mensajeDe(fallo, 'No se ha podido leer la cuenta. Toca la mesa otra vez para reintentarlo.')),
    )
    return () => {
      vigente = false
    }
  }, [mesa, version, leer])

  async function pagar(metodo) {
    setOcupado(true)
    setError(null)
    try {
      setCobro(await cobrar(mesa, metodo))
      alCobrar()
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido cobrar. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  function imprimir() {
    document.body.classList.add('imprimiendo-ticket')
    const limpiar = () => document.body.classList.remove('imprimiendo-ticket')
    window.addEventListener('afterprint', limpiar, { once: true })
    window.print()
  }

  const datos = cobro ?? cuenta
  const conLineas = datos && datos.lineas.length > 0
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {arriba}
        {error && <AvisoApp>{error}</AvisoApp>}
        {!datos && !error && <div role="status" aria-label="Cargando la cuenta" className="h-40 rounded-lg bg-linea motion-safe:animate-pulse" />}
        {datos && !conLineas && !cobro && (
          <div className="grid place-items-center gap-2 py-10 text-center text-tinta-suave">
            <ReceiptText aria-hidden="true" className="size-10" />
            <p>Esta mesa no tiene nada pendiente de cobro.</p>
          </div>
        )}
        {conLineas && <Lineas datos={datos} />}
        {cuenta?.sin_servir > 0 && !cobro && (
          <AvisoApp rol="status">
            {cuenta.sin_servir === 1 ? 'Hay 1 ronda' : `Hay ${cuenta.sin_servir} rondas`} sin servir todavía. Se puede cobrar igual.
          </AvisoApp>
        )}
      </div>

      {conLineas && (
        <div className="space-y-3 border-t border-linea p-4">
          <dl className="space-y-1 tabular-nums">
            <div className="flex justify-between text-sm text-tinta-suave"><dt>Base imponible</dt><dd>{euros(datos.base_centimos)}</dd></div>
            <div className="flex justify-between text-sm text-tinta-suave"><dt>IVA (10 %)</dt><dd>{euros(datos.iva_centimos)}</dd></div>
            <div className="flex items-baseline justify-between pt-1">
              <dt className="text-tinta-suave">Total</dt>
              <dd className="titular text-5xl">{euros(datos.total_centimos)}</dd>
            </div>
          </dl>

          {cobro ? (
            <>
              <p role="status" className="flex items-center gap-2 font-semibold text-exito">
                <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
                Cobrado {METODO[cobro.metodo]} a las {hora(cobro.cobrado_en)}. La mesa queda cerrada.
              </p>
              <button type="button" onClick={imprimir} className={`${botonSecundario} inline-flex items-center justify-center gap-2`}>
                <Printer aria-hidden="true" className="size-5" />
                Imprimir ticket
              </button>
              {createPortal(<Ticket cobro={cobro} restaurante={restaurante} />, document.body)}
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={ocupado}
                onClick={() => pagar('efectivo')}
                aria-label="Cobrar en efectivo"
                className={`${botonCobro} bg-efectivo text-[#04261a] hover:bg-efectivo-fuerte`}
              >
                <Banknote aria-hidden="true" className="size-6" />
                Efectivo
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => pagar('tarjeta')}
                aria-label="Cobrar con tarjeta"
                className={`${botonCobro} bg-tarjeta text-[#04213a] hover:bg-tarjeta-fuerte`}
              >
                <CreditCard aria-hidden="true" className="size-6" />
                Tarjeta
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Lineas({ datos }) {
  return (
    <table className="w-full">
      <caption className="sr-only">Platos de la cuenta</caption>
      <thead className="sr-only">
        <tr><th>Plato</th><th>Importe</th></tr>
      </thead>
      <tbody className="divide-y divide-linea">
        {datos.lineas.map((l) => (
          <tr key={`${l.plato_id}-${l.precio_centimos}`}>
            <td className="py-2.5 pr-2">
              <span className="font-semibold text-tinta-suave tabular-nums">{l.cantidad} ×</span> <span className="font-semibold">{l.nombre}</span>
              {l.cantidad > 1 && !deMenu(l) && <span className="block text-sm text-tinta-suave tabular-nums">{euros(l.precio_centimos)} cada uno</span>}
            </td>
            <td className="py-2.5 text-right align-top tabular-nums">
              {deMenu(l) ? <span className="text-sm text-tinta-suave">{INCLUIDO}</span> : euros(l.importe_centimos)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Solo se ve al imprimir (index.css). Es un resumen para el cliente, no una factura.
function Ticket({ cobro, restaurante }) {
  return (
    <div className="ticket-impresion mx-auto max-w-[80mm] p-2 font-mono text-sm text-black">
      <p className="text-center text-lg font-bold">{restaurante}</p>
      <p className="text-center">Mesa {cobro.mesa} · {new Date(cobro.cobrado_en).toLocaleString('es-ES')}</p>
      {cobro.puesto?.nombre && <p className="text-center">Cobrado en {cobro.puesto.nombre}</p>}
      <hr className="my-2 border-dashed border-black" />
      {cobro.lineas.map((l) => (
        <p key={`${l.plato_id}-${l.precio_centimos}`} className="flex justify-between gap-2">
          <span>{l.cantidad} x {l.nombre}</span>
          <span>{deMenu(l) ? INCLUIDO : euros(l.importe_centimos)}</span>
        </p>
      ))}
      <hr className="my-2 border-dashed border-black" />
      <p className="flex justify-between"><span>Base imponible</span><span>{euros(cobro.base_centimos)}</span></p>
      <p className="flex justify-between"><span>IVA 10 %</span><span>{euros(cobro.iva_centimos)}</span></p>
      <p className="flex justify-between text-base font-bold"><span>TOTAL</span><span>{euros(cobro.total_centimos)}</span></p>
      <p className="mt-1">Pagado {METODO[cobro.metodo]}</p>
      <hr className="my-2 border-dashed border-black" />
      <p className="text-center">Ticket n.º {cobro.id} · No es una factura</p>
      <p className="text-center">¡Gracias por tu visita!</p>
    </div>
  )
}
