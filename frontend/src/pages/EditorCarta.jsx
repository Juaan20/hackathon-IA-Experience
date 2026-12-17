import { CookingPot, GlassWater } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { crearCategoria, leerCartaDueno, leerEnlacesMesas, marcarAgotado, renombrarCategoria } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import ImagenPlato from '../components/ImagenPlato.jsx'
import FormPlato from '../components/dueno/FormPlato.jsx'
import MenuDia from '../components/dueno/MenuDia.jsx'
import Mesas from '../components/dueno/Mesas.jsx'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import PuertaDueno from '../components/dueno/PuertaDueno.jsx'
import { botonPrincipal, botonTexto, campo } from '../estilos.js'
import { euros, mensajeDe, nombresDe } from '../formato.js'

const PESTANAS = [['carta', 'Carta'], ['qr', 'QR']]
const DESTINOS = [['cocina', 'Cocina', CookingPot], ['barra', 'Barra', GlassWater]]
const selector = 'min-h-11 rounded-lg border-2 border-control bg-papel px-2 font-semibold'

// ?ver=mesas era la pestaña antigua de QR: se sigue entendiendo. Etapa 9: la Sala se ha ido al TPV,
// así que ?ver=sala (y cualquier otro valor) abre Carta.
const pestanaDe = (ver) => (ver === 'qr' || ver === 'mesas' ? 'qr' : 'carta')

// /dueno/carta: «Mesas y carta». Pestañas Carta (editor, agotados y menú del día) y QR.
// La pestaña va en la URL (?ver=qr) para poder enlazarla; sin parámetro, Carta.
export default function EditorCarta() {
  const [parametros, setParametros] = useSearchParams()
  const pestana = pestanaDe(parametros.get('ver'))
  return (
    <PuertaDueno>
      {(cuenta, recargar) => (
        <MenuDueno cuenta={cuenta}>
          <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4">
            <title>{`Mesas y carta - ${cuenta.restaurante.nombre}`}</title>
            <h1 className="titular text-titulo print:hidden">Mesas y carta</h1>
            <div role="tablist" aria-label="Mesas y carta" className="mt-3 mb-4 flex gap-1 overflow-x-auto border-b-2 border-linea print:hidden">
              {PESTANAS.map(([clave, texto]) => (
                <button
                  key={clave}
                  type="button"
                  role="tab"
                  aria-selected={pestana === clave}
                  onClick={() => setParametros(clave === 'carta' ? {} : { ver: clave }, { replace: true })}
                  className={`-mb-0.5 min-h-11 border-b-4 px-4 font-semibold ${
                    pestana === clave ? 'border-boli text-boli' : 'border-transparent text-tinta-suave hover:text-boli'
                  }`}
                >
                  {texto}
                </button>
              ))}
            </div>
            {pestana === 'carta' && <Editor rid={cuenta.restaurante.id} />}
            {pestana === 'qr' && <Mesas cuenta={cuenta} recargar={recargar} />}
          </main>
        </MenuDueno>
      )}
    </PuertaDueno>
  )
}

function Editor({ rid }) {
  const [carta, setCarta] = useState(null)
  const [error, setError] = useState(null)
  const [editando, setEditando] = useState(null) // { plato } | { categoriaInicial }

  const cargar = () =>
    leerCartaDueno().then(
      (leida) => {
        setCarta(leida)
        setError(null)
      },
      (fallo) => setError(mensajeDe(fallo, 'No se ha podido leer la carta. Inténtalo de nuevo.')),
    )
  useEffect(() => {
    cargar()
  }, [])

  // F29: el cambio de agotado se ve al momento, con lo que devuelve la API.
  const cambiarPlato = (nuevo) =>
    setCarta((previa) => ({ ...previa, platos: previa.platos.map((p) => (p.id === nuevo.id ? { ...p, ...nuevo } : p)) }))

  if (!carta) {
    return (
      <div className="max-w-3xl">
        {error ? <AvisoApp>{error}</AvisoApp> : <div role="status" aria-label="Cargando la carta" className="h-40 rounded-lg bg-linea motion-safe:animate-pulse" />}
      </div>
    )
  }

  const agotados = carta.platos.filter((p) => p.agotado).length
  return (
    <div className="max-w-3xl space-y-4">
      <MenuDia carta={carta} />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h2 className="titular text-titulo">Tu carta</h2>
          <p className="text-tinta-suave">
            {carta.platos.length} {carta.platos.length === 1 ? 'plato' : 'platos'}
            {agotados > 0 && ` · ${agotados} ${agotados === 1 ? 'agotado' : 'agotados'}`}.{' '}
            <VerComoCliente rid={rid} />
          </p>
        </div>
        <button type="button" onClick={() => setEditando({ categoriaInicial: carta.categorias[0]?.id })} className={`${botonPrincipal} w-auto!`}>
          Nuevo plato
        </button>
      </div>
      {error && <AvisoApp>{error}</AvisoApp>}

      {carta.categorias.map((categoria) => (
        <Categoria
          key={categoria.id}
          categoria={categoria}
          platos={carta.platos.filter((p) => p.categoria_id === categoria.id)}
          alergenos={carta.alergenos}
          alRenombrada={cargar}
          alEditar={(plato) => setEditando({ plato })}
          alNuevo={() => setEditando({ categoriaInicial: categoria.id })}
          alCambiarPlato={cambiarPlato}
        />
      ))}

      <NuevaCategoria alCreada={cargar} />

      {editando && (
        <FormPlato
          plato={editando.plato ?? null}
          categorias={carta.categorias}
          alergenos={carta.alergenos}
          categoriaInicial={editando.categoriaInicial}
          alCerrar={() => setEditando(null)}
          alGuardado={async () => {
            setEditando(null)
            await cargar()
          }}
        />
      )}
    </div>
  )
}

function resumenAlergenos(plato, alergenos) {
  if (!plato.ficha_revisada) return 'Ficha sin revisar: el cliente verá «No consta»'
  const partes = []
  if (plato.alergenos.length) partes.push(`Alérgenos: ${nombresDe(plato.alergenos, alergenos).join(', ')}`)
  if (plato.trazas.length) partes.push(`Trazas: ${nombresDe(plato.trazas, alergenos).join(', ')}`)
  return partes.join(' · ') || 'La ficha no indica ninguno de los 14'
}

function Categoria({ categoria, platos, alergenos, alRenombrada, alEditar, alNuevo, alCambiarPlato }) {
  const [renombrando, setRenombrando] = useState(false)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const destino = categoria.destino ?? 'cocina'
  const IconoDestino = destino === 'barra' ? GlassWater : CookingPot

  async function guardar(nombre, nuevoDestino) {
    setOcupado(true)
    try {
      await renombrarCategoria(categoria.id, nombre, nuevoDestino)
      setRenombrando(false)
      setError(null)
      await alRenombrada()
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido guardar la categoría.'))
    } finally {
      setOcupado(false)
    }
  }

  function renombrar(evento) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    guardar(datos.get('nombre'), datos.get('destino'))
  }

  return (
    <section aria-label={categoria.nombre} className="rounded-lg bg-papel p-3">
      {renombrando ? (
        <form onSubmit={renombrar} className="flex flex-wrap items-end gap-2">
          <label className="block min-w-0 flex-1 basis-48">
            <span className="font-semibold">Nombre de la categoría</span>
            <input name="nombre" defaultValue={categoria.nombre} required maxLength={40} className={`mt-1 ${campo}`} />
          </label>
          <label className="block">
            <span className="font-semibold">Se prepara en</span>
            <select name="destino" defaultValue={destino} aria-label="Se prepara en" className={`mt-1 block ${selector}`}>
              {DESTINOS.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </label>
          <button disabled={ocupado} className={botonTexto}>Guardar</button>
          <button type="button" onClick={() => setRenombrando(false)} className={botonTexto}>Cancelar</button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="titular text-2xl">{categoria.nombre}</h2>
          <div className="flex flex-wrap items-center gap-1">
            <label className="flex items-center gap-2 text-tinta-suave">
              <IconoDestino aria-hidden="true" className="size-5 text-boli" />
              <span className="text-sm">Se prepara en</span>
              <select
                aria-label={`${categoria.nombre}: se prepara en`}
                value={destino}
                disabled={ocupado}
                onChange={(e) => guardar(categoria.nombre, e.target.value)}
                className={`${selector} text-tinta`}
              >
                {DESTINOS.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
              </select>
            </label>
            <button type="button" onClick={() => setRenombrando(true)} className={botonTexto}>Cambiar nombre</button>
            <button type="button" onClick={alNuevo} className={botonTexto}>Añadir plato</button>
          </div>
        </div>
      )}
      {error && <div className="mt-2"><AvisoApp>{error}</AvisoApp></div>}
      {platos.length === 0 ? (
        <p className="mt-2 text-tinta-suave">Sin platos. Esta categoría no sale en la carta hasta que tenga alguno.</p>
      ) : (
        <ul className="mt-2 divide-y-2 divide-dashed divide-linea">
          {platos.map((plato) => (
            <FilaPlato key={plato.id} plato={plato} alergenos={alergenos} alEditar={() => alEditar(plato)} alCambiar={alCambiarPlato} />
          ))}
        </ul>
      )}
    </section>
  )
}

function FilaPlato({ plato, alergenos, alEditar, alCambiar }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  async function cambiarAgotado() {
    setOcupado(true)
    setError(null)
    try {
      const nuevo = await marcarAgotado(plato.id, !plato.agotado)
      alCambiar({ ...nuevo, id: plato.id, agotado: nuevo?.agotado ?? !plato.agotado })
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido cambiar. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <li className="py-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={alEditar} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left hover:bg-boli-claro">
          <ImagenPlato imagen={plato.imagen} className="size-14" agotado={Boolean(plato.agotado)} />
          <span className="min-w-0 flex-1">
            <span className="flex justify-between gap-3">
              <span className={`font-bold ${plato.agotado ? 'text-tinta-suave line-through' : ''}`}>{plato.nombre}</span>
              <span className="shrink-0 tabular-nums">{euros(plato.precio_centimos)}</span>
            </span>
            <span className="block text-sm text-tinta-suave">
              {plato.agotado && <span className="font-bold text-tinta">Agotado: no se puede pedir · </span>}
              {resumenAlergenos(plato, alergenos)}
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-pressed={Boolean(plato.agotado)}
          aria-label={`Agotado: ${plato.nombre}`}
          disabled={ocupado}
          onClick={cambiarAgotado}
          className={`min-h-11 w-28 shrink-0 rounded-lg border-2 px-2 font-bold active:translate-y-px ${
            plato.agotado ? 'border-tinta bg-tinta text-white hover:bg-tinta-suave' : 'border-control bg-papel text-tinta hover:bg-boli-claro'
          }`}
        >
          {plato.agotado ? 'Agotado' : 'Disponible'}
        </button>
      </div>
      {error && <div className="mt-1"><AvisoApp>{error}</AvisoApp></div>}
    </li>
  )
}

function NuevaCategoria({ alCreada }) {
  const [error, setError] = useState(null)
  async function crear(evento) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    try {
      await crearCategoria(datos.get('nombre'), datos.get('destino'))
      formulario.reset()
      setError(null)
      await alCreada()
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido crear la categoría.'))
    }
  }
  return (
    <form onSubmit={crear} className="space-y-2 rounded-lg border-2 border-dashed border-control p-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-0 flex-1 basis-48">
          <span className="font-semibold">Nueva categoría</span>
          <input name="nombre" required maxLength={40} placeholder="Por ejemplo: Arroces" className={`mt-1 ${campo}`} />
        </label>
        <label className="block">
          <span className="font-semibold">Se prepara en</span>
          <select name="destino" defaultValue="cocina" aria-label="Nueva categoría: se prepara en" className={`mt-1 block ${selector}`}>
            {DESTINOS.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
          </select>
        </label>
      </div>
      {error && <AvisoApp>{error}</AvisoApp>}
      <button className={botonTexto}>Añadir categoría</button>
    </form>
  )
}

// Etapa 8: la mesa 1 con su token (sin él, la carta se ve pero no deja pedir).
function VerComoCliente({ rid }) {
  const [ruta, setRuta] = useState(`/r/${rid}/mesa/1`)
  useEffect(() => {
    let vigente = true
    leerEnlacesMesas().then((mesas) => vigente && mesas[0] && setRuta(mesas[0].ruta), () => {})
    return () => {
      vigente = false
    }
  }, [])
  return <Link to={ruta} className="font-semibold text-boli underline">Ver como cliente</Link>
}
