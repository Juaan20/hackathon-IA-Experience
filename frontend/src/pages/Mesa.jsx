import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useParams } from 'react-router'
import { crearPedido, fijarRestaurante, leerCarta, leerPedido } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import Asistente from '../components/mesa/Asistente.jsx'
import BarraPedido from '../components/mesa/BarraPedido.jsx'
import Cabecera from '../components/mesa/Cabecera.jsx'
import EstadoPedido from '../components/mesa/EstadoPedido.jsx'
import HojaAlergias from '../components/mesa/HojaAlergias.jsx'
import HojaPlato from '../components/mesa/HojaPlato.jsx'
import ListaPlatos from '../components/mesa/ListaPlatos.jsx'
import Revision from '../components/mesa/Revision.jsx'
import { botonSecundario } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import { guardarMesa, leerMesa } from '../mesaGuardada.js'
import { useConsulta } from '../usarConsulta.js'

export default function Mesa() {
  const { n, rid } = useParams()
  fijarRestaurante(rid) // /r/:rid/mesa/:n; sin rid, la demo
  // Lo que recuerda el móvil va por restaurante y mesa (la demo conserva su clave de siempre).
  const mesa = Number(n)
  const guardada = rid && rid !== 'demo' ? `${rid}:${n}` : mesa
  const sinIA = new URLSearchParams(useLocation().search).get('ia') === 'no'

  const { datos: carta, sinConexion: sinCarta } = useConsulta((previa) => previa ?? leerCarta(), 2500)
  const { datos: rondas, sinConexion: sinRondas, escribir: escribirRondas } = useConsulta(leerRondas, 2500)
  const [misAlergias, setMisAlergias] = useState(() => leerMesa(guardada).alergenos)
  const [vista, setVista] = useState('carta') // carta | revision | estado
  const [lineas, setLineas] = useState([])
  const [borrador, setBorrador] = useState(null)
  const [errorBorrador, setErrorBorrador] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [hoja, setHoja] = useState(null) // { alergiasAntes } | { plato, indice }
  const [cambiando, setCambiando] = useState(null) // índice de la línea que se va a sustituir
  const revisionActual = useRef(0)
  const principal = useRef(null)

  async function leerRondas(previas) {
    const leidas = await Promise.all(leerMesa(guardada).codigos.map(async (codigo) => {
      const previa = previas?.find((p) => p.codigo === codigo)
      if (previa?.estado === 'servido' || previa?.estado === 'anulado') return previa // ya no cambia
      try {
        return await leerPedido(codigo)
      } catch (error) {
        if (error.codigo !== 'pedido_no_existe') throw error
        guardarMesa(guardada, { codigos: leerMesa(guardada).codigos.filter((c) => c !== codigo) })
        return null
      }
    }))
    return leidas.filter(Boolean)
  }

  function irA(nueva) {
    flushSync(() => setVista(nueva))
    principal.current.focus({ preventScroll: true })
    window.scrollTo(0, nueva === 'carta' ? document.getElementById('carta').offsetTop : 0)
  }

  function guardarAlergias(codigos) {
    const enOrden = carta.alergenos.map((a) => a.codigo).filter((c) => codigos.includes(c))
    guardarMesa(guardada, { alergenos: enOrden })
    setMisAlergias(enOrden)
  }

  // Cualquier cambio de plato, nota o alergias crea otro borrador: el anterior deja de poder enviarse.
  async function revisar(nuevas) {
    const esta = ++revisionActual.current
    setLineas(nuevas)
    setCambiando(null)
    setBorrador(null)
    setErrorBorrador(null)
    irA(nuevas.length ? 'revision' : 'carta')
    if (!nuevas.length) return
    try {
      const pedido = await crearPedido({ mesa, alergenos_marcados: misAlergias, sin_ia: sinIA, lineas: nuevas })
      if (esta === revisionActual.current) setBorrador(pedido)
    } catch (error) {
      if (esta === revisionActual.current) {
        setErrorBorrador(mensajeDe(error, 'No se ha podido revisar el pedido. Inténtalo de nuevo.'))
      }
    }
  }

  function guardarLinea(linea) {
    if (hoja.indice === null) setLineas([...lineas, linea])
    else revisar(lineas.with(hoja.indice, linea))
  }

  function corregido(nuevo) {
    const yaNoActivos = borrador.alergenos_activos.filter((c) => !nuevo.alergenos_activos.includes(c))
    if (misAlergias.some((c) => yaNoActivos.includes(c))) {
      guardarAlergias(misAlergias.filter((c) => !yaNoActivos.includes(c)))
    }
    setBorrador(nuevo)
  }

  function enviado(pedido) {
    guardarMesa(guardada, { codigos: [...leerMesa(guardada).codigos, pedido.codigo] })
    escribirRondas((previas) => [...(previas ?? []), pedido])
    setLineas([])
    setBorrador(null)
    irA('estado')
  }

  function cerrarAlergias() {
    setHoja(null)
    if (vista === 'revision' && hoja.alergiasAntes.join() !== misAlergias.join()) revisar(lineas)
  }

  if (!Number.isInteger(mesa) || mesa < 1 || mesa > (carta?.mesas ?? Infinity)) {
    return (
      <main className="px-6 py-12 text-center">
        <h1 className="titular text-titulo">Esta mesa no existe. Pide ayuda al personal</h1>
      </main>
    )
  }

  const alergenos = carta?.alergenos
  return (
    <div className="mx-auto max-w-xl">
      <title>{`Mesa ${mesa} - ${carta?.restaurante ?? 'La Comanda'}`}</title>
      <Cabecera
        restaurante={carta?.restaurante ?? 'La Comanda'}
        mesa={mesa}
        sinIA={sinIA}
        misAlergias={misAlergias}
        alergenos={alergenos}
        ocupado={ocupado}
        alAbrirAlergias={() => setHoja({ alergiasAntes: misAlergias })}
      />
      <main ref={principal} tabIndex={-1} className="outline-none">
        {(sinCarta || sinRondas) && <div className="px-3 pb-3"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}

        {vista === 'revision' && (
          <div className="px-3 pb-6">
            <Revision
              borrador={borrador}
              errorBorrador={errorBorrador}
              alergenos={alergenos}
              platos={carta?.platos}
              misAlergias={misAlergias}
              ocupado={ocupado}
              setOcupado={setOcupado}
              alReintentar={() => revisar(lineas)}
              alCorregido={corregido}
              alRecordar={(codigos) => guardarAlergias([...misAlergias, ...codigos])}
              alEnviado={enviado}
              alEditar={(indice) => setHoja({ plato: carta.platos.find((p) => p.id === lineas[indice].plato_id), indice })}
              alQuitar={(indice) => revisar(lineas.toSpliced(indice, 1))}
              alCambiarPlato={(indice) => {
                setCambiando(indice)
                irA('carta')
              }}
              alSeguir={() => irA('carta')}
            />
          </div>
        )}

        {vista !== 'revision' && rondas?.length > 0 && (
          <section aria-label="Tus rondas" className="space-y-3 px-3 pb-3">
            {rondas.toReversed().map((pedido) => (
              <EstadoPedido key={pedido.codigo} pedido={pedido} alergenos={alergenos} alVolver={() => irA('carta')} />
            ))}
            {vista === 'estado' && rondas.at(-1).estado !== 'anulado' && (
              <button type="button" onClick={() => irA('carta')} className={botonSecundario}>Pedir otra ronda</button>
            )}
          </section>
        )}

        {vista === 'carta' && (
          <div id="carta">
            {cambiando !== null && (
              <div className="mx-3 mb-2 rounded-lg border-2 border-boli bg-papel p-3">
                <p className="font-bold">
                  Elige el plato que sustituye a {carta.platos.find((p) => p.id === lineas[cambiando].plato_id).nombre}. La nota se conserva.
                </p>
                <button type="button" onClick={() => revisar(lineas)} className={`mt-2 ${botonSecundario}`}>No cambiarlo</button>
              </div>
            )}
            {carta ? (
              <ListaPlatos carta={carta} alElegir={(plato) => setHoja({ plato, indice: cambiando })} />
            ) : (
              <div role="status" aria-label="Cargando la carta" className="space-y-2 px-3">
                {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-22 rounded-lg bg-linea motion-safe:animate-pulse" />)}
              </div>
            )}
            <Asistente sinIA={sinIA} />
            <footer className="px-4 py-6 text-center text-tinta-suave">
              Demo con datos inventados. No escribas datos personales reales.
            </footer>
            {lineas.length > 0 && <BarraPedido lineas={lineas} platos={carta.platos} alRevisar={() => revisar(lineas)} />}
          </div>
        )}
      </main>

      {hoja?.alergiasAntes && (
        <HojaAlergias alergenos={alergenos} marcadas={misAlergias} alCambiar={guardarAlergias} alCerrar={cerrarAlergias} />
      )}
      {hoja?.plato && (
        <HojaPlato
          plato={hoja.plato}
          linea={lineas[hoja.indice]}
          alergenos={alergenos}
          alGuardar={guardarLinea}
          alCerrar={() => setHoja(null)}
        />
      )}
    </div>
  )
}
