import { Camera, Check, DoorOpen, LogOut, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { guardarRestaurante, guardarZonas, quitarLogo, reiniciarDemo, salir, subirLogo } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import PuertaDueno from '../components/dueno/PuertaDueno.jsx'
import Puestos from '../components/dueno/Puestos.jsx'
import { botonPrincipal, botonSecundario, botonTexto, campo, COLORES_MARCA, colorDeMarca } from '../estilos.js'
import { mensajeDe } from '../formato.js'
import { reducirFoto } from '../reducirFoto.js'
import { useEnvio } from '../usarEnvio.js'

const tarjeta = 'space-y-3 rounded-lg bg-papel p-4'
const botonConIcono = `${botonSecundario} inline-flex w-auto! items-center gap-2`
const MAX_LEMA = 80
const MAX_ZONAS = 10
const aNumero = (texto) => (texto.trim() === '' ? Number.NaN : Number(texto))

// /dueno/ajustes: datos y marca del restaurante (F30), zonas de la sala (F31), apertura de mesas (etapa 10),
// puestos de trabajo (etapa 9) y cerrar sesión.
// Las mesas y sus QR están en Mesas y carta.
export default function Ajustes() {
  return (
    <PuertaDueno>
      {(cuenta, recargar) => (
        <MenuDueno cuenta={cuenta}>
          <main className="mx-auto max-w-4xl space-y-4 px-3 py-4 sm:px-4">
            <title>{`Ajustes - ${cuenta.restaurante.nombre}`}</title>
            <h1 className="titular text-4xl">Ajustes</h1>
            <Datos cuenta={cuenta} recargar={recargar} />
            <Zonas cuenta={cuenta} recargar={recargar} />
            <AperturaMesas cuenta={cuenta} recargar={recargar} />
            <Puestos />
            {cuenta.demo_reinicio && <Demo recargar={recargar} />}
            <Sesion email={cuenta.email} />
          </main>
        </MenuDueno>
      )}
    </PuertaDueno>
  )
}

function Datos({ cuenta, recargar }) {
  const { mesas } = cuenta.restaurante
  const [nombre, setNombre] = useState(cuenta.restaurante.nombre)
  const [color, setColor] = useState(COLORES_MARCA[cuenta.restaurante.color] ? cuenta.restaurante.color : 'azul')
  const [lema, setLema] = useState(cuenta.restaurante.lema ?? '')
  const [logo, setLogo] = useState(cuenta.restaurante.logo ?? null)
  const [logoOcupado, setLogoOcupado] = useState(false)
  const [errorLogo, setErrorLogo] = useState(null)
  const envio = useEnvio()

  async function elegirLogo(evento) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    setLogoOcupado(true)
    setErrorLogo(null)
    try {
      const imagen = await reducirFoto(archivo, 0.85, 512)
      const actualizada = await subirLogo(imagen)
      setLogo(actualizada?.restaurante?.logo ?? null)
      await recargar()
    } catch (fallo) {
      setErrorLogo(mensajeDe(fallo, 'No se ha podido guardar el logo. Inténtalo de nuevo.'))
    } finally {
      setLogoOcupado(false)
    }
  }

  async function borrarLogo() {
    setLogoOcupado(true)
    setErrorLogo(null)
    try {
      await quitarLogo()
      setLogo(null)
      await recargar()
    } catch (fallo) {
      setErrorLogo(mensajeDe(fallo, 'No se ha podido quitar el logo. Inténtalo de nuevo.'))
    } finally {
      setLogoOcupado(false)
    }
  }

  function guardar(evento) {
    evento.preventDefault()
    envio.enviar(async () => {
      await guardarRestaurante({ nombre: nombre.trim(), mesas, color, lema: lema.trim() })
      await recargar()
    }, 'Guardado. La carta de tus clientes ya sale así.')
  }

  return (
    <form onSubmit={guardar} aria-labelledby="titulo-restaurante" className={tarjeta}>
      <h2 id="titulo-restaurante" className="titular text-2xl">Tu restaurante</h2>
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          <label className="block">
            <span className="font-semibold">Nombre</span>
            <input name="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={60} className={`mt-1 ${campo}`} />
          </label>
          <div>
            <label htmlFor="lema" className="font-semibold">Lema</label>
            <input
              id="lema"
              name="lema"
              value={lema}
              onChange={(e) => setLema(e.target.value)}
              maxLength={MAX_LEMA}
              placeholder="Por ejemplo: Cocina de mercado y tapas"
              aria-describedby="ayuda-lema"
              className={`mt-1 ${campo}`}
            />
            <span id="ayuda-lema" className="mt-1 block text-sm text-tinta-suave">
              Sale debajo del nombre en la carta. {lema.length} de {MAX_LEMA} caracteres.
            </span>
          </div>
          <section aria-label="Logo del lugar" className="space-y-2">
            <h3 className="font-semibold">Logo o foto del lugar</h3>
            <div className="flex items-center gap-3">
              {logo ? (
                <img src={logo} alt="" className="size-16 shrink-0 rounded-full bg-barra object-cover ring-1 ring-linea" />
              ) : (
                <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-barra text-tinta-suave">
                  <Camera className="size-6" />
                </span>
              )}
              <div className="flex min-w-0 flex-col gap-1">
                <input
                  type="file"
                  accept="image/*"
                  id="logo-restaurante"
                  onChange={elegirLogo}
                  disabled={logoOcupado}
                  className="sr-only"
                />
                <label htmlFor="logo-restaurante" className={`${botonSecundario} inline-flex w-auto! cursor-pointer items-center gap-2`}>
                  <Camera aria-hidden="true" className="size-5" />
                  {logo ? 'Cambiar logo' : 'Elegir logo'}
                </label>
                {logo && (
                  <button
                    type="button"
                    onClick={borrarLogo}
                    disabled={logoOcupado}
                    className={`${botonTexto} inline-flex items-center gap-1.5`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Quitar logo
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-tinta-suave">Sale en lo alto de la carta de tus clientes, en lugar de la inicial. JPEG, PNG o WebP.</p>
            {errorLogo && <AvisoApp>{errorLogo}</AvisoApp>}
          </section>
          <fieldset>
            <legend className="font-semibold">Color de la carta</legend>
            <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {Object.entries(COLORES_MARCA).map(([clave, { nombre: nombreColor, fondo }]) => (
                <label
                  key={clave}
                  className="flex min-h-11 cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-transparent p-1.5 hover:bg-boli-claro has-checked:border-boli has-checked:bg-boli-claro has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-boli"
                >
                  <input type="radio" name="color" value={clave} checked={color === clave} onChange={() => setColor(clave)} className="sr-only" />
                  <span aria-hidden="true" className="grid size-10 place-items-center rounded-full text-white" style={{ backgroundColor: fondo }}>
                    {color === clave && <Check className="size-5" />}
                  </span>
                  <span className="text-sm font-semibold">{nombreColor}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <VistaPrevia nombre={nombre} lema={lema} color={color} logo={logo} />
      </div>
      {envio.error && <AvisoApp>{envio.error}</AvisoApp>}
      {envio.hecho && <p role="status" className="font-semibold text-exito">{envio.hecho}</p>}
      <button disabled={envio.ocupado} className={`${botonPrincipal} sm:w-auto!`}>Guardar</button>
    </form>
  )
}

// Cabecera de la carta del cliente en pequeño, como en components/mesa/Cabecera.jsx.
function VistaPrevia({ nombre, lema, color, logo }) {
  const fondo = colorDeMarca(color)
  return (
    <figure className="self-start">
      <figcaption className="mb-1 text-sm font-semibold text-tinta-suave">Así empieza tu carta</figcaption>
      <div aria-hidden="true" className="rounded-lg px-4 pt-3 pb-4 text-white" style={{ backgroundColor: fondo }}>
        <p className="inline-flex min-h-7 items-center rounded-full bg-black/20 px-2.5 text-sm font-bold">Mesa 1</p>
        <div className="mt-3 flex items-center gap-3">
          {logo ? (
            <img src={logo} alt="" className="size-12 shrink-0 rounded-full bg-white object-cover" />
          ) : (
            <span className="titular grid size-12 shrink-0 place-items-center rounded-full bg-white text-3xl" style={{ color: fondo }}>
              {nombre.trim().charAt(0).toUpperCase() || '?'}
            </span>
          )}
          <div className="min-w-0">
            <p className="titular text-2xl leading-none wrap-break-word">{nombre.trim() || 'Tu restaurante'}</p>
            {lema.trim() && <p className="mt-1 text-sm leading-snug">{lema}</p>}
          </div>
        </div>
      </div>
    </figure>
  )
}

// F31: zonas de la sala. Si nunca se han guardado, la API devuelve una zona «Sala» con todas las mesas.
function comprobarZonas(zonas, mesas) {
  if (zonas.length < 1 || zonas.length > MAX_ZONAS) return `Pon entre 1 y ${MAX_ZONAS} zonas.`
  for (const z of zonas) {
    const nombre = z.nombre.trim()
    if (!nombre || nombre.length > 30) return 'Cada zona necesita un nombre de hasta 30 caracteres.'
    if (!Number.isInteger(z.desde) || !Number.isInteger(z.hasta) || z.desde < 1 || z.hasta > mesas || z.desde > z.hasta) {
      return `En «${nombre}», las mesas tienen que ir de 1 a ${mesas} y «desde» no puede ser mayor que «hasta».`
    }
  }
  const ordenadas = [...zonas].sort((a, b) => a.desde - b.desde)
  for (let i = 1; i < ordenadas.length; i++) {
    if (ordenadas[i].desde <= ordenadas[i - 1].hasta) return `«${ordenadas[i - 1].nombre.trim()}» y «${ordenadas[i].nombre.trim()}» comparten mesas.`
  }
  return null
}

function Zonas({ cuenta, recargar }) {
  const { mesas } = cuenta.restaurante
  const [zonas, setZonas] = useState(() =>
    (cuenta.restaurante.zonas?.length ? cuenta.restaurante.zonas : [{ nombre: 'Sala', desde: 1, hasta: mesas }]).map((z, i) => ({ ...z, clave: i })))
  const [aviso, setAviso] = useState(null)
  const envio = useEnvio()

  const cambiar = (clave, cambio) => setZonas((previas) => previas.map((z) => (z.clave === clave ? { ...z, ...cambio } : z)))
  const quitar = (clave) => setZonas((previas) => previas.filter((z) => z.clave !== clave))
  function anadir() {
    const ultima = Math.max(0, ...zonas.map((z) => z.hasta || 0))
    const desde = Math.min(ultima + 1, mesas)
    setZonas((previas) => [...previas, { nombre: '', desde, hasta: mesas, clave: Math.max(-1, ...previas.map((z) => z.clave)) + 1 }])
  }

  const sinZona = Array.from({ length: mesas }, (_, i) => i + 1).filter((n) => !zonas.some((z) => n >= z.desde && n <= z.hasta))

  function guardar(evento) {
    evento.preventDefault()
    const problema = comprobarZonas(zonas, mesas)
    setAviso(problema)
    if (problema) return
    envio.enviar(async () => {
      await guardarZonas(zonas.map(({ nombre, desde, hasta }) => ({ nombre: nombre.trim(), desde, hasta })))
      await recargar()
    }, 'Zonas guardadas. El plano de sala ya las usa.')
  }

  return (
    <form onSubmit={guardar} aria-labelledby="titulo-zonas" className={tarjeta}>
      <h2 id="titulo-zonas" className="titular text-2xl">Zonas de la sala</h2>
      <p className="text-tinta-suave">
        Agrupa tus {mesas} mesas por zonas (comedor, terraza, barra…). El plano de mesas del TPV las enseña así.
      </p>
      <ul className="space-y-3">
        {zonas.map((zona, i) => (
          <li key={zona.clave} className="flex flex-wrap items-end gap-2 rounded-lg bg-barra p-3">
            <label className="block min-w-0 flex-1 basis-40">
              <span className="text-sm font-semibold">Nombre<span className="sr-only"> de la zona {i + 1}</span></span>
              <input value={zona.nombre} onChange={(e) => cambiar(zona.clave, { nombre: e.target.value })} required maxLength={30} className={`mt-1 ${campo}`} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Desde la mesa<span className="sr-only"> (zona {i + 1})</span></span>
              <input
                type="number" min={1} max={mesas} inputMode="numeric" required
                value={Number.isNaN(zona.desde) ? '' : zona.desde}
                onChange={(e) => cambiar(zona.clave, { desde: aNumero(e.target.value) })}
                className={`mt-1 w-24! ${campo}`}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Hasta la mesa<span className="sr-only"> (zona {i + 1})</span></span>
              <input
                type="number" min={1} max={mesas} inputMode="numeric" required
                value={Number.isNaN(zona.hasta) ? '' : zona.hasta}
                onChange={(e) => cambiar(zona.clave, { hasta: aNumero(e.target.value) })}
                className={`mt-1 w-24! ${campo}`}
              />
            </label>
            <button
              type="button"
              onClick={() => quitar(zona.clave)}
              disabled={zonas.length === 1}
              aria-label={`Quitar la zona ${zona.nombre.trim() || i + 1}`}
              className={`${botonTexto} inline-flex min-w-11 items-center justify-center no-underline`}
            >
              <Trash2 aria-hidden="true" className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      {sinZona.length > 0 && (
        <p className="text-sm text-tinta-suave">
          {sinZona.length === 1 ? `La mesa ${sinZona[0]} no está` : `Las mesas ${sinZona.join(', ')} no están`} en ninguna zona: saldrán en «Otras».
        </p>
      )}
      <button type="button" onClick={anadir} disabled={zonas.length >= MAX_ZONAS} className={`${botonTexto} inline-flex items-center gap-1`}>
        <Plus aria-hidden="true" className="size-5" />
        Añadir zona
      </button>
      {aviso && <AvisoApp>{aviso}</AvisoApp>}
      {envio.error && <AvisoApp>{envio.error}</AvisoApp>}
      {envio.hecho && <p role="status" className="font-semibold text-exito">{envio.hecho}</p>}
      <div>
        <button disabled={envio.ocupado} className={`${botonPrincipal} sm:w-auto!`}>Guardar las zonas</button>
      </div>
    </form>
  )
}

// Etapa 10 (plan 18): `auto_abrir`. Se guarda al tocar el interruptor, con el resto de datos tal como están guardados.
function AperturaMesas({ cuenta, recargar }) {
  const { nombre, mesas, color, lema } = cuenta.restaurante
  const [activa, setActiva] = useState(Boolean(cuenta.restaurante.auto_abrir))
  const envio = useEnvio()

  function cambiar() {
    const nueva = !activa
    setActiva(nueva)
    envio.enviar(async () => {
      try {
        await guardarRestaurante({ nombre, mesas, color, lema: lema ?? '', auto_abrir: nueva })
      } catch (fallo) {
        setActiva(!nueva)
        throw fallo
      }
      await recargar()
    }, nueva
      ? 'Guardado: la mesa se abre sola cuando un cliente escanea su QR.'
      : 'Guardado: las mesas se abren desde el TPV.')
  }

  return (
    <section aria-labelledby="titulo-apertura" className={tarjeta}>
      <h2 id="titulo-apertura" className="titular text-2xl">Apertura de mesas</h2>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p id="nombre-auto-abrir" className="flex items-center gap-2 font-semibold">
            <DoorOpen aria-hidden="true" className="size-5 shrink-0 text-boli" />
            Abrir la mesa al escanear el QR
          </p>
          <div id="ayuda-auto-abrir" className="mt-1 space-y-1 text-tinta-suave">
            <p>
              <span className="font-semibold text-tinta">Activado, más cómodo:</span> el primer cliente que escanea el QR abre
              la mesa y puede pedir sin esperar al camarero.
            </p>
            <p>
              <span className="font-semibold text-tinta">Desactivado, más control:</span> la mesa la abre el camarero desde el
              TPV al sentar a los clientes. Así, una foto del QR no sirve para pedir desde fuera del local.
            </p>
            <p>En los dos casos, al cobrar la cuenta la mesa se cierra y los móviles dejan de poder pedir.</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={activa}
          aria-labelledby="nombre-auto-abrir"
          aria-describedby="ayuda-auto-abrir"
          disabled={envio.ocupado}
          onClick={cambiar}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors disabled:opacity-60 ${
            activa ? 'border-boli bg-boli' : 'border-control bg-barra'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block size-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${
              activa ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      <p className="text-sm font-semibold" aria-hidden="true">{activa ? 'Activado' : 'Desactivado'}</p>
      {envio.error && <AvisoApp>{envio.error}</AvisoApp>}
      {envio.hecho && <p role="status" className="font-semibold text-exito">{envio.hecho}</p>}
    </section>
  )
}

// Solo en desarrollo/demo (cuenta.demo_reinicio): recarga El Somarda con las horas de hoy para ensayar.
function Demo({ recargar }) {
  const [confirmar, setConfirmar] = useState(false)
  const envio = useEnvio()

  function reiniciar() {
    envio.enviar(async () => {
      await reiniciarDemo()
      setConfirmar(false)
      await recargar()
    }, 'Demo reiniciada. Se han vuelto a cargar los datos de hoy.')
  }

  return (
    <section aria-labelledby="titulo-demo" className={tarjeta}>
      <h2 id="titulo-demo" className="titular text-2xl">Datos de la demo</h2>
      <p className="text-tinta-suave">
        Solo disponible en desarrollo y en la demo. Vuelve a cargar la carta, los pedidos y el histórico de la demo con las horas de hoy.
      </p>
      {confirmar ? (
        <div className="space-y-3 rounded-lg border-2 border-revisar-borde bg-revisar p-3">
          <p className="font-semibold">
            Se borran los pedidos, cobros y llamadas de la demo y se recarga su carta. No toca tu cuenta, los puestos ni los QR. Los móviles abiertos tendrán que volver a escanear su QR.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={envio.ocupado}
              onClick={reiniciar}
              className={`${botonPrincipal} w-auto!`}
            >
              {envio.ocupado ? 'Reiniciando…' : 'Sí, reiniciar la demo'}
            </button>
            <button type="button" disabled={envio.ocupado} onClick={() => setConfirmar(false)} className={`${botonSecundario} w-auto!`}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmar(true)} className={`${botonSecundario} inline-flex w-auto! items-center gap-2`}>
          <RotateCcw aria-hidden="true" className="size-5" />
          Reiniciar demo
        </button>
      )}
      {envio.error && <AvisoApp>{envio.error}</AvisoApp>}
      {envio.hecho && <p role="status" className="font-semibold text-exito">{envio.hecho}</p>}
    </section>
  )
}

function Sesion({ email }) {
  const navegar = useNavigate()

  async function cerrar() {
    try {
      await salir()
    } finally {
      navegar('/entrar')
    }
  }

  return (
    <section aria-labelledby="titulo-sesion" className={tarjeta}>
      <h2 id="titulo-sesion" className="titular text-2xl">Tu cuenta</h2>
      <p className="text-tinta-suave">Has entrado como <span className="font-semibold text-tinta">{email}</span>.</p>
      <button type="button" onClick={cerrar} className={botonConIcono}>
        <LogOut aria-hidden="true" className="size-5" />
        Cerrar sesión
      </button>
    </section>
  )
}
