import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { crearCategoria, leerCartaDueno, renombrarCategoria } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import FormPlato from '../components/dueno/FormPlato.jsx'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import PuertaDueno from '../components/dueno/PuertaDueno.jsx'
import { botonPrincipal, botonTexto, campo } from '../estilos.js'
import { euros, mensajeDe, nombresDe } from '../formato.js'

// /dueno/carta (etapa 5, editor mínimo): crear y renombrar categorías; crear y editar platos.
export default function EditorCarta() {
  return (
    <PuertaDueno>
      {(cuenta) => (
        <>
          <MenuDueno cuenta={cuenta} />
          <Editor rid={cuenta.restaurante.id} />
        </>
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

  if (!carta) {
    return (
      <main className="mx-auto max-w-3xl px-3 py-4">
        {error ? <AvisoApp>{error}</AvisoApp> : <div role="status" aria-label="Cargando la carta" className="h-40 rounded-lg bg-linea motion-safe:animate-pulse" />}
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4">
      <title>{`Carta - ${carta.restaurante}`}</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="titular text-titulo">Tu carta</h1>
          <p className="text-tinta-suave">
            {carta.platos.length} {carta.platos.length === 1 ? 'plato' : 'platos'}.{' '}
            <Link to={`/r/${rid}/mesa/1`} className="font-semibold text-boli underline">Ver como cliente</Link>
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
    </main>
  )
}

function resumenAlergenos(plato, alergenos) {
  if (!plato.ficha_revisada) return 'Ficha sin revisar: el cliente verá «No consta»'
  const partes = []
  if (plato.alergenos.length) partes.push(`Alérgenos: ${nombresDe(plato.alergenos, alergenos).join(', ')}`)
  if (plato.trazas.length) partes.push(`Trazas: ${nombresDe(plato.trazas, alergenos).join(', ')}`)
  return partes.join(' · ') || 'La ficha no indica ninguno de los 14'
}

function Categoria({ categoria, platos, alergenos, alRenombrada, alEditar, alNuevo }) {
  const [renombrando, setRenombrando] = useState(false)
  const [error, setError] = useState(null)

  async function renombrar(evento) {
    evento.preventDefault()
    try {
      await renombrarCategoria(categoria.id, new FormData(evento.currentTarget).get('nombre'))
      setRenombrando(false)
      setError(null)
      await alRenombrada()
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido cambiar el nombre.'))
    }
  }

  return (
    <section aria-label={categoria.nombre} className="rounded-lg bg-papel p-3">
      {renombrando ? (
        <form onSubmit={renombrar} className="flex flex-wrap items-end gap-2">
          <label className="block min-w-0 flex-1">
            <span className="font-semibold">Nombre de la categoría</span>
            <input name="nombre" defaultValue={categoria.nombre} required maxLength={40} className={`mt-1 ${campo}`} />
          </label>
          <button className={botonTexto}>Guardar</button>
          <button type="button" onClick={() => setRenombrando(false)} className={botonTexto}>Cancelar</button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="titular text-2xl">{categoria.nombre}</h2>
          <div className="flex gap-1">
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
            <li key={plato.id}>
              <button type="button" onClick={() => alEditar(plato)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-boli-claro">
                <img src={plato.imagen} alt="" width="48" height="48" loading="lazy" className="size-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-3">
                    <span className="font-bold">{plato.nombre}</span>
                    <span className="shrink-0 tabular-nums">{euros(plato.precio_centimos)}</span>
                  </span>
                  <span className="block text-sm text-tinta-suave">{resumenAlergenos(plato, alergenos)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NuevaCategoria({ alCreada }) {
  const [error, setError] = useState(null)
  async function crear(evento) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    try {
      await crearCategoria(new FormData(formulario).get('nombre'))
      formulario.reset()
      setError(null)
      await alCreada()
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido crear la categoría.'))
    }
  }
  return (
    <form onSubmit={crear} className="space-y-2 rounded-lg border-2 border-dashed border-control p-3">
      <label className="block">
        <span className="font-semibold">Nueva categoría</span>
        <input name="nombre" required maxLength={40} placeholder="Por ejemplo: Arroces" className={`mt-1 ${campo}`} />
      </label>
      {error && <AvisoApp>{error}</AvisoApp>}
      <button className={botonTexto}>Añadir categoría</button>
    </form>
  )
}
