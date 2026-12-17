import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { guardarRestaurante, regenerarQr } from '../../api.js'
import { botonPrincipal, botonSecundario, campo } from '../../estilos.js'
import { useEnvio } from '../../usarEnvio.js'
import AvisoApp from '../AvisoApp.jsx'
import CodigosQr from '../CodigosQr.jsx'

// Si suben las mesas, los QR nuevos hay que imprimirlos y, con zonas guardadas, las nuevas mesas caen en «Otras».
function textoGuardado(antes, ahora, conZonas) {
  if (!(ahora > antes)) return 'Guardado.'
  const nuevas = ahora - antes === 1 ? `la mesa ${ahora}` : `las mesas ${antes + 1}${ahora - antes === 2 ? ' y ' : ' a '}${ahora}`
  return `Guardado. Ya hay ${ahora} mesas. Imprime el QR de ${nuevas}${conZonas ? ' y asígnalas a una zona en Ajustes' : ''}.`
}

// Pestaña «QR» de Mesas y carta: cuántas mesas hay y su QR para imprimir. Las cuentas abiertas se cobran en el TPV.
export default function Mesas({ cuenta, recargar }) {
  const { nombre, mesas, color, lema } = cuenta.restaurante
  const envio = useEnvio()
  const regenerar = useEnvio()
  const [version, setVersion] = useState(0)

  function guardar(evento) {
    evento.preventDefault()
    const total = Number(new FormData(evento.currentTarget).get('mesas'))
    envio.enviar(async () => {
      await guardarRestaurante({ nombre, mesas: total, color, lema })
      await recargar()
    }, textoGuardado(mesas, total, cuenta.restaurante.zonas?.length > 0))
  }

  // Etapa 8: si se ha filtrado una foto de un QR (o alguien pide desde fuera), se cambian todos.
  function regenerarTodos() {
    if (!window.confirm('Los QR impresos dejarán de funcionar y tendrás que imprimir los nuevos. ¿Cambiar todos los QR?')) return
    regenerar.enviar(async () => {
      await regenerarQr()
      setVersion((v) => v + 1)
    }, 'QR nuevos listos. Imprímelos y cambia los de las mesas.')
  }

  return (
    <>
      <h2 className="titular text-2xl print:hidden">Mesas y sus QR</h2>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <form onSubmit={guardar} className="flex flex-wrap items-end gap-3 rounded-lg bg-papel p-4">
          <label className="block">
            <span className="font-semibold">Número de mesas</span>
            <input name="mesas" type="number" min={1} max={100} defaultValue={mesas} required inputMode="numeric" className={`mt-1 w-32! ${campo}`} />
          </label>
          <button disabled={envio.ocupado} className={`${botonPrincipal} w-auto!`}>Guardar</button>
          {envio.hecho && <p role="status" className="basis-full font-semibold text-exito">{envio.hecho}</p>}
          {envio.error && <div className="basis-full"><AvisoApp>{envio.error}</AvisoApp></div>}
        </form>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={regenerar.ocupado} onClick={regenerarTodos} className={`${botonSecundario} inline-flex w-auto! items-center gap-2`}>
            <RefreshCw aria-hidden="true" className="size-5" />
            Regenerar QR
          </button>
          <button type="button" onClick={() => window.print()} className={`${botonPrincipal} w-auto!`}>Imprimir los QR</button>
        </div>
      </div>
      <p className="mt-3 text-tinta-suave print:hidden">
        Cada QR lleva una clave secreta de su mesa: solo quien está sentado puede pedir o llamar al camarero.
        No cambia aunque edites la carta o el nombre; si se filtra una foto de un QR, pulsa «Regenerar QR».
      </p>
      {regenerar.hecho && <p role="status" className="mt-2 font-semibold text-exito print:hidden">{regenerar.hecho}</p>}
      {regenerar.error && <div className="mt-2 print:hidden"><AvisoApp>{regenerar.error}</AvisoApp></div>}
      <CodigosQr mesas={mesas} version={version} />
    </>
  )
}
