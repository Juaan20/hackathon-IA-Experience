import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { MessageCircleQuestion } from 'lucide-react'
import { useLocation, useParams } from 'react-router'
import { crearPedido, fijarRestaurante, fijarSesionMesa, fijarTokenMesa, leerCarta, leerPedido, unirseMesa } from '../api.js'
import { esFoto } from '../components/ImagenPlato.jsx'
import AvisoApp from '../components/AvisoApp.jsx'
import Asistente from '../components/mesa/Asistente.jsx'
import BarraCategorias from '../components/mesa/BarraCategorias.jsx'
import BarraPedido from '../components/mesa/BarraPedido.jsx'
import Cabecera from '../components/mesa/Cabecera.jsx'
import EstadoPedido from '../components/mesa/EstadoPedido.jsx'
import EstadoSesion from '../components/mesa/EstadoSesion.jsx'
import HojaAlergias from '../components/mesa/HojaAlergias.jsx'
import HojaDieta from '../components/mesa/HojaDieta.jsx'
import HojaLaMesa from '../components/mesa/HojaLaMesa.jsx'
import HojaPlato from '../components/mesa/HojaPlato.jsx'
import ListaPlatos from '../components/mesa/ListaPlatos.jsx'
import { HojaMenu, TarjetaMenu } from '../components/mesa/MenuDia.jsx'
import { CintaAlergias, PreguntaAlergias } from '../components/mesa/PreguntaAlergias.jsx'
import Revision from '../components/mesa/Revision.jsx'
import { botonSecundario } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import { ContextoIdioma, useIdiomaGuardado } from '../idioma.js'
import { guardarMesa, guardarSesionMesa, leerMesa, olvidarSesionMesa, sesionDeMesa, tokenDeMesa } from '../mesaGuardada.js'
import { useConsulta } from '../usarConsulta.js'

const SIN_PEDIDO = { lineas: [], menus: [] }

export default function Mesa() {
  const idioma = useIdiomaGuardado()
  const { t, tr } = idioma
  const { n, rid } = useParams()
  fijarRestaurante(rid) // /r/:rid/mesa/:n; sin rid, las rutas /api sin restaurante
  // Lo que recuerda el móvil va por restaurante y mesa.
  const mesa = Number(n)
  const guardada = rid ? `${rid}:${n}` : mesa
  const busqueda = new URLSearchParams(useLocation().search)
  const sinIA = busqueda.get('ia') === 'no'
  // Etapa 8: el QR trae el token de la mesa (?k=). Se guarda en el móvil y se quita de la barra de direcciones.
  const [token] = useState(() => tokenDeMesa(guardada, busqueda.get('k')))
  fijarTokenMesa(token)
  useEffect(() => {
    if (!busqueda.has('k')) return
    const url = new URL(window.location.href)
    url.searchParams.delete('k')
    window.history.replaceState(window.history.state, '', url)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Etapa 10 (plan 18): con el token del QR, el móvil se une a la mesa abierta y recibe su token de sesión.
  // Un escaneo nuevo (?k= en la URL) se une otra vez; al recargar se reutiliza la sesión guardada.
  // estado: sin_qr | uniendo | abierta | cerrada (409 mesa_cerrada) | terminada (403 sesion_no_valida) | error
  const [sesion, setSesion] = useState(() => {
    if (!token) return { estado: 'sin_qr' }
    const guardadaSesion = busqueda.has('k') ? null : sesionDeMesa(guardada)
    return guardadaSesion ? { estado: 'abierta', token: guardadaSesion } : { estado: 'uniendo' }
  })
  fijarSesionMesa(sesion.estado === 'abierta' ? sesion.token : null)
  const puedePedir = sesion.estado === 'abierta'
  const avisoSesion = useRef(null)
  const unido = useRef(false) // en StrictMode el efecto se repite: así solo se une una vez

  async function unirse(intentos = 0) {
    try {
      const { sesion: nueva } = await unirseMesa(mesa)
      guardarSesionMesa(guardada, nueva)
      setSesion({ estado: 'abierta', token: nueva })
    } catch (error) {
      if (error.codigo === 'mesa_cerrada') setSesion({ estado: 'cerrada', intentos })
      else if (error.codigo === 'mesa_sin_permiso') {
        olvidarSesionMesa(guardada) // el token del QR ya no vale (QR regenerado)
        setSesion({ estado: 'sin_qr' })
      } else setSesion({ estado: 'error' })
    }
  }

  function reintentarUnirse() {
    setSesion((previa) => ({ ...previa, comprobando: true }))
    unirse(sesion.estado === 'cerrada' ? (sesion.intentos ?? 0) + 1 : 0)
  }

  useEffect(() => {
    if (sesion.estado !== 'uniendo' || unido.current || !Number.isInteger(mesa)) return
    unido.current = true
    unirse()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // La carta se vuelve a leer cada 30 s: así un plato agotado (F29) deja de poder pedirse.
  const { datos: carta, sinConexion: sinCarta, escribir: escribirCarta } = useConsulta(() => leerCarta(), 30_000)
  const { datos: rondas, sinConexion: sinRondas, escribir: escribirRondas } = useConsulta(leerRondas, 2500)
  const [misAlergias, setMisAlergias] = useState(() => leerMesa(guardada).alergenos)
  const [dieta, setDieta] = useState(() => leerMesa(guardada).dieta ?? null)
  const [preguntado, setPreguntado] = useState(() => leerMesa(guardada).preguntado)
  const [vista, setVista] = useState('carta') // carta | revision | estado
  const [pedido, setPedido] = useState(SIN_PEDIDO) // lo que se está pidiendo en este móvil: { lineas, menus }
  const [borrador, setBorrador] = useState(null)
  const [errorBorrador, setErrorBorrador] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  // { alergiasAntes } | { plato, indice } | { menu: true, indice } | { mesa: true }
  const [hoja, setHoja] = useState(null)
  const [cambiando, setCambiando] = useState(null) // índice de la línea que se va a sustituir
  const revisionActual = useRef(0)
  const principal = useRef(null)

  // Si el servidor dice que la sesión ya no vale (mesa cobrada, cerrada o caducada), se olvida en este móvil.
  useEffect(() => {
    function cerrada() {
      olvidarSesionMesa(guardada)
      setSesion({ estado: 'terminada' })
      setHoja((actual) => (actual?.mesa ? null : actual))
    }
    window.addEventListener('sesion-mesa-cerrada', cerrada)
    return () => window.removeEventListener('sesion-mesa-cerrada', cerrada)
  }, [guardada])

  // Sin sesión no se puede pedir ni llamar: se lleva al cliente al aviso que explica por qué.
  function mostrarAvisoSesion() {
    if (vista !== 'carta') irA('carta')
    window.scrollTo(0, 0)
    avisoSesion.current?.focus({ preventScroll: true })
  }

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

  function guardarDieta(nueva) {
    guardarMesa(guardada, { dieta: nueva })
    setDieta(nueva)
  }

  // F26: la pregunta inicial ya no vuelve a salir en este móvil y mesa.
  function contestado() {
    guardarMesa(guardada, { preguntado: true })
    setPreguntado(true)
  }

  // Cualquier cambio de plato, menú, nota o alergias crea otro borrador: el anterior deja de poder enviarse.
  async function revisar(nuevo) {
    const esta = ++revisionActual.current
    setPedido(nuevo)
    setCambiando(null)
    setBorrador(null)
    setErrorBorrador(null)
    const vacio = !nuevo.lineas.length && !nuevo.menus.length
    irA(vacio ? 'carta' : 'revision')
    if (vacio) return
    if (!puedePedir) {
      setErrorBorrador(sesion.estado === 'terminada' ? t.sesionTerminadaTexto : t.noPuedesPedir)
      return
    }
    try {
      const respuesta = await crearPedido({
        mesa, alergenos_marcados: misAlergias, sin_ia: sinIA, lineas: nuevo.lineas, menus: nuevo.menus,
      })
      if (esta === revisionActual.current) setBorrador(respuesta)
    } catch (error) {
      // F29: si algo se ha agotado mientras tanto, la carta se vuelve a leer para que salga tachado.
      if (error.codigo === 'plato_agotado') leerCarta().then(escribirCarta, () => {})
      if (esta === revisionActual.current) {
        setErrorBorrador(mensajeDe(error, error.codigo === 'plato_agotado' ? t.errorAgotado : t.errorRevisar))
      }
    }
  }

  function guardarLinea(linea) {
    if (hoja.indice === null) setPedido({ ...pedido, lineas: [...pedido.lineas, linea] })
    else revisar({ ...pedido, lineas: pedido.lineas.with(hoja.indice, linea) })
  }

  function guardarMenu(menu) {
    if (hoja.indice === null) setPedido({ ...pedido, menus: [...pedido.menus, menu] })
    else revisar({ ...pedido, menus: pedido.menus.with(hoja.indice, menu) })
  }

  function corregido(nuevo) {
    const yaNoActivos = borrador.alergenos_activos.filter((c) => !nuevo.alergenos_activos.includes(c))
    if (misAlergias.some((c) => yaNoActivos.includes(c))) {
      guardarAlergias(misAlergias.filter((c) => !yaNoActivos.includes(c)))
    }
    setBorrador(nuevo)
  }

  function enviado(ronda) {
    guardarMesa(guardada, { codigos: [...leerMesa(guardada).codigos, ronda.codigo] })
    escribirRondas((previas) => [...(previas ?? []), ronda])
    setPedido(SIN_PEDIDO)
    setBorrador(null)
    irA('estado')
  }

  function cerrarAlergias() {
    setHoja(null)
    if (!preguntado) contestado()
    if (vista === 'revision' && hoja.alergiasAntes.join() !== misAlergias.join()) revisar(pedido)
  }

  const abrirAlergias = () => setHoja({ alergiasAntes: misAlergias })

  if (!Number.isInteger(mesa) || mesa < 1 || mesa > (carta?.mesas ?? Infinity)) {
    return (
      <ContextoIdioma value={idioma}>
        <main className="px-6 py-12 text-center">
          <h1 className="titular text-titulo">{t.mesaNoExiste}</h1>
        </main>
      </ContextoIdioma>
    )
  }

  const alergenos = carta?.alergenos
  const categorias = carta?.categorias.filter((c) => carta.platos.some((p) => p.categoria_id === c.id)) ?? []
  const menuDia = carta?.menu_dia ?? null
  const hayPedido = pedido.lineas.length > 0 || pedido.menus.length > 0
  // De fondo en la cabecera, la foto del plato más caro.
  const fotoCabecera = carta?.platos.filter((p) => esFoto(p.imagen)).toSorted((a, b) => b.precio_centimos - a.precio_centimos)[0]?.imagen
  const verCarta = vista === 'carta'

  return (
    <ContextoIdioma value={idioma}>
      <div className="mesa-pagina mx-auto max-w-xl">
        <title>{`${t.mesa(mesa)} - ${carta?.restaurante ?? 'La Comanda'}`}</title>
        <Cabecera
          restaurante={carta?.restaurante ?? 'La Comanda'}
          marca={carta?.marca}
          foto={fotoCabecera}
          mesa={mesa}
          sinIA={sinIA}
          misAlergias={misAlergias}
          alergenos={alergenos}
          dieta={dieta}
          ocupado={ocupado}
          alAbrirAlergias={abrirAlergias}
          alAbrirDieta={() => setHoja({ dieta: true })}
          alAbrirMesa={() => (puedePedir ? setHoja({ mesa: true }) : mostrarAvisoSesion())}
        />

        {(misAlergias.length > 0 || (verCarta && categorias.length > 0)) && (
          <div className="mesa-barra sticky top-0 z-20 border-b border-linea bg-barra">
            {misAlergias.length > 0 && (
              <CintaAlergias misAlergias={misAlergias} alergenos={alergenos} ocupado={ocupado} alCambiar={abrirAlergias} />
            )}
            {verCarta && categorias.length > 0 && <BarraCategorias categorias={categorias} />}
          </div>
        )}

        <main ref={principal} tabIndex={-1} className="mesa-main pt-3 outline-none">
          {(sinCarta || sinRondas) && <div className="px-3 pb-3 md:px-0"><AvisoApp rol="status">{t.sinConexion}</AvisoApp></div>}
          {sesion.estado === 'sin_qr' && (
            <div ref={avisoSesion} tabIndex={-1} className="px-3 pb-3 outline-none md:px-0"><AvisoApp rol="status">{t.escaneaQr}</AvisoApp></div>
          )}
          {!puedePedir && sesion.estado !== 'sin_qr' && (
            <div className="px-3 pb-3 md:px-0">
              <EstadoSesion
                ref={avisoSesion}
                estado={sesion.estado}
                intentos={sesion.intentos}
                comprobando={sesion.comprobando}
                alReintentar={reintentarUnirse}
              />
            </div>
          )}

          {vista === 'revision' && (
            <div className="px-3 pb-6 md:px-0">
              <Revision
                borrador={borrador}
                errorBorrador={errorBorrador}
                alergenos={alergenos}
                platos={carta?.platos}
                misAlergias={misAlergias}
                ocupado={ocupado}
                setOcupado={setOcupado}
                alReintentar={() => revisar(pedido)}
                alCorregido={corregido}
                alRecordar={(codigos) => guardarAlergias([...misAlergias, ...codigos])}
                alEnviado={enviado}
                alEditar={(indice) => setHoja({ plato: carta.platos.find((p) => p.id === pedido.lineas[indice].plato_id), indice })}
                alQuitar={(indice) => revisar({ ...pedido, lineas: pedido.lineas.toSpliced(indice, 1) })}
                alCambiarPlato={(indice) => {
                  setCambiando(indice)
                  irA('carta')
                }}
                alEditarMenu={(indice) => menuDia && setHoja({ menu: true, indice })}
                alQuitarMenu={(indice) => revisar({ ...pedido, menus: pedido.menus.toSpliced(indice, 1) })}
                alSeguir={() => irA('carta')}
              />
            </div>
          )}

          {vista !== 'revision' && rondas?.length > 0 && (
            <section aria-label={t.tusRondas} className="space-y-3 px-3 pb-3 md:px-0">
              {rondas.toReversed().map((ronda) => (
                <EstadoPedido key={ronda.codigo} pedido={ronda} alergenos={alergenos} alVolver={() => irA('carta')} />
              ))}
              {vista === 'estado' && rondas.at(-1).estado !== 'anulado' && (
                <button type="button" onClick={() => irA('carta')} className={botonSecundario}>{t.pedirOtraRonda}</button>
              )}
            </section>
          )}

          {verCarta && (
            <div id="carta">
              {!preguntado && misAlergias.length === 0 && carta && (
                <PreguntaAlergias alNinguna={contestado} alMarcar={abrirAlergias} />
              )}
              {cambiando !== null && (
                <div className="mx-3 mb-2 rounded-xl border-2 border-boli bg-papel p-3 md:mx-0">
                  <p className="font-bold">
                    {t.eligeSustituto(tr(carta.platos.find((p) => p.id === pedido.lineas[cambiando].plato_id).nombre))}
                  </p>
                  <button type="button" onClick={() => revisar(pedido)} className={`mt-2 ${botonSecundario}`}>{t.noCambiarlo}</button>
                </div>
              )}
              {carta ? (
                <>
                  {menuDia && cambiando === null && (
                    <TarjetaMenu menu={menuDia} enPedido={pedido.menus.length} alElegir={() => setHoja({ menu: true, indice: null })} />
                  )}
                  <ListaPlatos carta={carta} misAlergias={misAlergias} dieta={dieta} alElegir={(plato) => setHoja({ plato, indice: cambiando })} />
                </>
              ) : (
                <div role="status" aria-label={t.cargandoCarta} className="space-y-2.5 px-3 pt-3">
                  <div className="h-9 w-40 rounded-lg bg-linea motion-safe:animate-pulse" />
                  {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-28 rounded-xl bg-linea motion-safe:animate-pulse" />)}
                </div>
              )}
              <Asistente sinIA={sinIA} platos={carta?.platos ?? []} alergenos={alergenos ?? []} />
              <footer className="px-4 pt-6 pb-24 text-center text-tinta-suave md:px-0">{t.pie}</footer>

              {/* «Preguntar» flota sobre la carta, justo encima de la barra del pedido. */}
              <div className="pointer-events-none sticky bottom-0 z-20">
                <div className="flex justify-end px-3 pb-3 md:px-0">
                  <a
                    href="#asistente"
                    className="pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-boli px-5 text-lg font-bold text-white transition-colors hover:bg-boli-fuerte"
                  >
                    <MessageCircleQuestion className="size-6 shrink-0" aria-hidden="true" />
                    {t.preguntar}
                  </a>
                </div>
                {hayPedido && carta && (
                  <div className="pointer-events-auto">
                    <BarraPedido
                      lineas={pedido.lineas}
                      menus={pedido.menus}
                      platos={carta.platos}
                      precioMenu={menuDia?.precio_centimos ?? 0}
                      alRevisar={() => (puedePedir ? revisar(pedido) : mostrarAvisoSesion())}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {hoja?.alergiasAntes && (
          <HojaAlergias alergenos={alergenos} marcadas={misAlergias} dieta={dieta} alCambiar={guardarAlergias} alCerrar={cerrarAlergias} />
        )}
        {hoja?.dieta && (
          <HojaDieta dieta={dieta} marcadas={misAlergias} alergenos={alergenos} alCambiar={guardarDieta} alCerrar={() => setHoja(null)} />
        )}
        {hoja?.plato && (
          <HojaPlato
            plato={hoja.plato}
            linea={pedido.lineas[hoja.indice]}
            alergenos={alergenos}
            misAlergias={misAlergias}
            alGuardar={guardarLinea}
            alCerrar={() => setHoja(null)}
          />
        )}
        {hoja?.menu && menuDia && (
          <HojaMenu
            menu={menuDia}
            platos={carta.platos}
            alergenos={alergenos}
            misAlergias={misAlergias}
            actual={hoja.indice === null ? null : pedido.menus[hoja.indice]}
            alGuardar={guardarMenu}
            alCerrar={() => setHoja(null)}
          />
        )}
        {hoja?.mesa && <HojaLaMesa mesa={mesa} alCerrar={() => setHoja(null)} />}
      </div>
    </ContextoIdioma>
  )
}
