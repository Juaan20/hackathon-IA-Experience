import { CookingPot, Copy, ExternalLink, KeyRound, MonitorSmartphone, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { borrarPuesto, cambiarPuesto, crearPuesto, leerPuestos } from '../../api.js'
import { botonPrincipal, botonSecundario, botonTexto, campo } from '../../estilos.js'
import { mensajeDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'

// Etapa 9 (plan 17): puestos de trabajo. Cada dispositivo del local (TPV o cocina) entra con su enlace y su código.
const TIPOS = {
  tpv: { texto: 'TPV', anadir: 'Añadir TPV', Icono: MonitorSmartphone, abrir: 'Abrir el TPV' },
  cocina: { texto: 'Cocina', anadir: 'Añadir cocina', Icono: CookingPot, abrir: 'Abrir la cocina' },
}
const MIN_CODIGO = 8
const MAX_CODIGO = 100
const botonConIcono = `${botonSecundario} inline-flex w-auto! items-center gap-2 text-base!`

// Errores del servidor con un texto que dice cómo arreglarlo.
function mensajePuesto(fallo, porDefecto) {
  if (fallo.codigo === 'clave_repetida') return 'Ese código ya lo usa otro puesto. Cada puesto necesita un código distinto.'
  if (fallo.codigo === 'ultimo_puesto') return 'Es el último puesto de su tipo: el restaurante necesita al menos un TPV y una cocina.'
  return mensajeDe(fallo, porDefecto)
}

function siguienteNombre(tipo, puestos) {
  const base = TIPOS[tipo].texto
  const usados = new Set(puestos.map((p) => p.nombre))
  for (let n = puestos.filter((p) => p.tipo === tipo).length + 1; ; n++) {
    if (!usados.has(`${base} ${n}`)) return `${base} ${n}`
  }
}

export default function Puestos() {
  const [puestos, setPuestos] = useState(null)
  const [error, setError] = useState(null)
  const [nuevo, setNuevo] = useState(null) // tipo del puesto que se está añadiendo

  const cargar = () =>
    leerPuestos().then(
      (leidos) => {
        setPuestos(leidos)
        setError(null)
      },
      (fallo) => setError(mensajeDe(fallo, 'No se han podido leer los puestos. Recarga la página.')),
    )
  useEffect(() => {
    cargar()
  }, [])

  return (
    <section aria-labelledby="titulo-puestos" className="space-y-4 rounded-lg bg-papel p-4">
      <div>
        <h2 id="titulo-puestos" className="titular text-2xl">Puestos de trabajo</h2>
        <p className="mt-1 max-w-prose text-tinta-suave">
          Cada pantalla del local es un puesto: el TPV cobra las mesas, atiende las llamadas y lleva la barra, y cocina ve sus comandas.
          Cada puesto entra con su enlace y su propio código, y solo ve lo suyo. Los códigos tienen que ser distintos entre sí
          y de al menos {MIN_CODIGO} caracteres. No uses la contraseña de tu cuenta.
        </p>
      </div>

      {error && <AvisoApp>{error}</AvisoApp>}
      {!puestos && !error && <div role="status" aria-label="Cargando los puestos" className="h-40 rounded-lg bg-linea motion-safe:animate-pulse" />}

      {puestos && (
        <ul aria-label="Puestos" className="space-y-3">
          {puestos.map((puesto) => (
            <Puesto
              key={puesto.id}
              puesto={puesto}
              ultimo={puestos.filter((p) => p.tipo === puesto.tipo).length === 1}
              alCambiar={cargar}
            />
          ))}
        </ul>
      )}

      {puestos && (nuevo ? (
        <NuevoPuesto
          tipo={nuevo}
          nombreInicial={siguienteNombre(nuevo, puestos)}
          alCancelar={() => setNuevo(null)}
          alCreado={async () => {
            setNuevo(null)
            await cargar()
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {Object.entries(TIPOS).map(([tipo, { anadir }]) => (
            <button key={tipo} type="button" onClick={() => setNuevo(tipo)} className={`${botonTexto} inline-flex items-center gap-1.5`}>
              <Plus aria-hidden="true" className="size-5" />
              {anadir}
            </button>
          ))}
        </div>
      ))}
    </section>
  )
}

function Puesto({ puesto, ultimo, alCambiar }) {
  const { texto, Icono, abrir } = TIPOS[puesto.tipo] ?? TIPOS.tpv
  const [modo, setModo] = useState(null) // null | 'codigo' | 'nombre' | 'quitar'
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const [hecho, setHecho] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const enlace = `${window.location.origin}${puesto.ruta}`

  async function hacer(accion, textoHecho) {
    setOcupado(true)
    setError(null)
    setHecho(null)
    try {
      await accion()
      setModo(null)
      setHecho(textoHecho)
      await alCambiar()
    } catch (fallo) {
      setError(mensajePuesto(fallo, 'No se ha podido guardar. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  function guardarCodigo(evento) {
    evento.preventDefault()
    const clave = new FormData(evento.currentTarget).get('clave')
    hacer(() => cambiarPuesto(puesto.id, { clave }), `Código guardado. ${puesto.nombre} tendrá que escribir el nuevo para entrar.`)
  }

  function guardarNombre(evento) {
    evento.preventDefault()
    const nombre = new FormData(evento.currentTarget).get('nombre').trim()
    hacer(() => cambiarPuesto(puesto.id, { nombre }), 'Nombre guardado.')
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace)
      setCopiado(true)
    } catch {
      setError('No se ha podido copiar. Selecciona el enlace y cópialo a mano.')
    }
  }

  const cambiarModo = (nuevo) => {
    setError(null)
    setHecho(null)
    setModo(modo === nuevo ? null : nuevo)
  }

  return (
    <li aria-label={puesto.nombre} className="space-y-3 rounded-lg border border-linea bg-barra p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-boli-claro text-boli">
          <Icono className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold">{puesto.nombre}</h3>
          <p className="text-sm text-tinta-suave">{texto}</p>
        </div>
        {puesto.con_codigo ? (
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-linea px-2.5 text-sm font-semibold">
            <KeyRound aria-hidden="true" className="size-4 text-exito" />
            Con código
          </span>
        ) : (
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-revisar-borde bg-revisar px-2.5 text-sm font-semibold">
            <TriangleAlert aria-hidden="true" className="size-4" />
            Sin código: aún no puede entrar
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p aria-label={`Enlace de ${puesto.nombre}`} className="min-w-0 flex-1 basis-64 rounded-lg border border-linea bg-papel px-3 py-2.5 font-mono text-sm break-all">
          {enlace}
        </p>
        <button type="button" onClick={copiar} aria-label={copiado ? `Enlace copiado de ${puesto.nombre}` : `Copiar enlace de ${puesto.nombre}`} className={botonConIcono}>
          <Copy aria-hidden="true" className="size-5" />
          {copiado ? 'Enlace copiado' : 'Copiar enlace'}
        </button>
        <a href={puesto.ruta} target="_blank" rel="noopener" aria-label={`${abrir} (${puesto.nombre}, se abre en otra pestaña)`} className={botonConIcono}>
          <ExternalLink aria-hidden="true" className="size-5" />
          {abrir}
        </a>
      </div>

      <div className="flex flex-wrap gap-1">
        <button type="button" aria-expanded={modo === 'codigo'} aria-label={`${puesto.con_codigo ? 'Cambiar código' : 'Poner código'} de ${puesto.nombre}`} onClick={() => cambiarModo('codigo')} className={`${botonTexto} inline-flex items-center gap-1.5`}>
          <KeyRound aria-hidden="true" className="size-4" />
          {puesto.con_codigo ? 'Cambiar código' : 'Poner código'}
        </button>
        <button type="button" aria-expanded={modo === 'nombre'} aria-label={`Cambiar nombre de ${puesto.nombre}`} onClick={() => cambiarModo('nombre')} className={`${botonTexto} inline-flex items-center gap-1.5`}>
          <Pencil aria-hidden="true" className="size-4" />
          Cambiar nombre
        </button>
        <button
          type="button"
          aria-expanded={modo === 'quitar'}
          aria-label={`Quitar ${puesto.nombre}`}
          disabled={ultimo}
          aria-describedby={ultimo ? `ultimo-${puesto.id}` : undefined}
          onClick={() => cambiarModo('quitar')}
          className={`${botonTexto} inline-flex items-center gap-1.5`}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          Quitar
        </button>
        {ultimo && (
          <p id={`ultimo-${puesto.id}`} className="self-center text-sm text-tinta-suave">
            {puesto.tipo === 'tpv' ? 'Es el único TPV' : `Es la única ${texto.toLowerCase()}`}: no se puede quitar.
          </p>
        )}
      </div>

      {modo === 'codigo' && (
        <form onSubmit={guardarCodigo} className="space-y-2 border-t border-linea pt-3">
          <label className="block">
            <span className="font-semibold">Nuevo código de {puesto.nombre}</span>
            <input name="clave" type="password" minLength={MIN_CODIGO} maxLength={MAX_CODIGO} required autoComplete="new-password" className={`mt-1 ${campo}`} />
          </label>
          <p className="text-sm text-tinta-suave">
            Entre {MIN_CODIGO} y {MAX_CODIGO} caracteres, distinto del de los demás puestos.
            {puesto.con_codigo && ' El código anterior deja de valer al momento.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button disabled={ocupado} className={`${botonPrincipal} sm:w-auto!`}>Guardar código</button>
            <button type="button" onClick={() => setModo(null)} className={botonTexto}>Cancelar</button>
          </div>
        </form>
      )}

      {modo === 'nombre' && (
        <form onSubmit={guardarNombre} className="space-y-2 border-t border-linea pt-3">
          <label className="block">
            <span className="font-semibold">Nombre del puesto</span>
            <input name="nombre" defaultValue={puesto.nombre} required maxLength={30} className={`mt-1 ${campo}`} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button disabled={ocupado} className={`${botonPrincipal} sm:w-auto!`}>Guardar nombre</button>
            <button type="button" onClick={() => setModo(null)} className={botonTexto}>Cancelar</button>
          </div>
        </form>
      )}

      {modo === 'quitar' && (
        <div role="group" aria-label={`Quitar ${puesto.nombre}`} className="space-y-2 border-t border-linea pt-3">
          <p className="font-semibold">¿Quitar «{puesto.nombre}»? Esa pantalla dejará de poder entrar.</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => hacer(() => borrarPuesto(puesto.id), null)}
              className={`${botonPrincipal} sm:w-auto!`}
            >
              Sí, quitar
            </button>
            <button type="button" onClick={() => setModo(null)} className={botonTexto}>Cancelar</button>
          </div>
        </div>
      )}

      {error && <AvisoApp>{error}</AvisoApp>}
      {hecho && <p role="status" className="font-semibold text-exito">{hecho}</p>}
    </li>
  )
}

function NuevoPuesto({ tipo, nombreInicial, alCancelar, alCreado }) {
  const { texto, Icono } = TIPOS[tipo]
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  async function crear(evento) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    setOcupado(true)
    setError(null)
    try {
      await crearPuesto({ tipo, nombre: datos.get('nombre').trim(), clave: datos.get('clave') || undefined })
      await alCreado()
    } catch (fallo) {
      setError(mensajePuesto(fallo, 'No se ha podido añadir el puesto. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={crear} aria-label={`Nuevo puesto: ${texto}`} className="space-y-3 rounded-lg border border-dashed border-control p-3 sm:p-4">
      <h3 className="flex items-center gap-2 text-lg font-bold">
        <Icono aria-hidden="true" className="size-5 text-boli" />
        Nuevo puesto: {texto}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="font-semibold">Nombre</span>
          <input name="nombre" defaultValue={nombreInicial} required maxLength={30} className={`mt-1 ${campo}`} />
        </label>
        <label className="block">
          <span className="font-semibold">Código</span>
          <input name="clave" type="password" minLength={MIN_CODIGO} maxLength={MAX_CODIGO} autoComplete="new-password" aria-describedby="ayuda-codigo-nuevo" className={`mt-1 ${campo}`} />
        </label>
      </div>
      <p id="ayuda-codigo-nuevo" className="text-sm text-tinta-suave">
        Si dejas el código vacío, el puesto no podrá entrar hasta que le pongas uno. Tiene que ser distinto del de los demás puestos.
      </p>
      {error && <AvisoApp>{error}</AvisoApp>}
      <div className="flex flex-wrap gap-2">
        <button disabled={ocupado} className={`${botonPrincipal} sm:w-auto!`}>Añadir puesto</button>
        <button type="button" onClick={alCancelar} className={botonTexto}>Cancelar</button>
      </div>
    </form>
  )
}
