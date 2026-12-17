import { Camera, LoaderCircle, Trash2, WandSparkles } from 'lucide-react'
import { useState } from 'react'
import { guardarPlato, quitarFotoPlato, subirFotoPlato, sugerirPlato } from '../../api.js'
import { botonPrincipal, botonSecundario, botonTexto, campo } from '../../estilos.js'
import { mensajeDe, nombresDe } from '../../formato.js'
import { reducirFoto } from '../../reducirFoto.js'
import AvisoApp from '../AvisoApp.jsx'
import Hoja from '../Hoja.jsx'
import ImagenPlato from '../ImagenPlato.jsx'
import { esFoto } from '../imagen.js'

const aTexto = (centimos) => (centimos == null ? '' : (centimos / 100).toFixed(2).replace('.', ','))
// "16,50" o "16.50" → 1650. Vacío → null. Lo demás, NaN (lo rechaza el formulario).
const aCentimos = (texto) => (texto.trim() === '' ? null : Math.round(Number(texto.trim().replace(',', '.')) * 100))
const cambiarEn = (lista, codigo, marcado) => (marcado ? [...lista, codigo] : lista.filter((c) => c !== codigo))
const clave = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
const unir = (a, b, orden) => orden.map((x) => x.codigo).filter((c) => a.includes(c) || b.includes(c))

// Etapa 7 (F38): qué se dice según de dónde sale la propuesta.
const AVISO_MODO = {
  ia: (plato) => `La IA cree que es «${plato}» y propone estos ingredientes.`,
  recetario: (plato) => `Propuesta del recetario para «${plato}».`,
  ninguno: () => 'No reconozco este plato: añade los ingredientes a mano.',
}

function Casillas({ leyenda, alergenos, marcados, alCambiar }) {
  return (
    <fieldset>
      <legend className="font-semibold">{leyenda}</legend>
      <div className="mt-1 grid grid-cols-2 gap-x-2">
        {alergenos.map(({ codigo, nombre }) => (
          <label key={codigo} className="flex min-h-11 items-center gap-2 rounded-lg px-1 hover:bg-boli-claro has-checked:bg-boli-claro">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-boli"
              checked={marcados.includes(codigo)}
              onChange={(e) => alCambiar(cambiarEn(marcados, codigo, e.target.checked))}
            />
            {nombre}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// Crear (plato null) o editar un plato del editor (etapa 5, plan 7.3 "Plato editado").
// Etapa 7: foto del plato (F37) y propuesta de ingredientes con IA o recetario (F38), que el dueño revisa.
export default function FormPlato({ plato, categorias, alergenos, categoriaInicial, alGuardado, alCerrar }) {
  const [datos, setDatos] = useState(() => ({
    nombre: plato?.nombre ?? '',
    categoria_id: plato?.categoria_id ?? categoriaInicial,
    precio: aTexto(plato?.precio_centimos),
    coste: aTexto(plato?.coste_centimos),
    descripcion: plato?.descripcion ?? '',
    ingredientes: plato?.ingredientes ?? [],
    trazas: plato?.trazas ?? [],
    ficha_revisada: plato?.ficha_revisada ?? false,
    vegano: plato?.vegano ?? false,
    vegetariano: plato?.vegano ? true : (plato?.vegetariano ?? false),
  }))
  // foto: la que ya tiene (URL), una nueva elegida (data URL) o «quitar».
  const [foto, setFoto] = useState(() => ({ actual: esFoto(plato?.imagen) ? plato.imagen : null, nueva: null, quitar: false }))
  const [sugerencia, setSugerencia] = useState(null) // { ocupado } | { modo, plato } | { error }
  const [idGuardado, setIdGuardado] = useState(plato?.id ?? null) // si el plato se crea pero falla la foto, no se duplica
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const cambiar = (campoNuevo) => setDatos((previos) => ({ ...previos, ...campoNuevo }))
  const cambiarIngrediente = (i, cambio) =>
    cambiar({ ingredientes: datos.ingredientes.with(i, { ...datos.ingredientes[i], ...cambio, sugerido: false }) })

  const imagenVisible = foto.nueva ?? (foto.quitar ? null : foto.actual)

  // Junta la propuesta con lo que ya hay: nunca borra lo que el dueño ha escrito.
  function aplicarSugerencia(propuesta) {
    setDatos((previos) => {
      const ingredientes = previos.ingredientes.map((i) => ({ ...i }))
      for (const nuevo of propuesta.ingredientes) {
        const igual = ingredientes.find((i) => clave(i.nombre) === clave(nuevo.nombre))
        if (igual) igual.alergenos = unir(igual.alergenos, nuevo.alergenos, alergenos)
        else if (ingredientes.length < 30) ingredientes.push({ ...nuevo, sugerido: true })
      }
      return {
        ...previos,
        nombre: previos.nombre.trim() ? previos.nombre : (propuesta.plato_detectado ?? ''),
        descripcion: previos.descripcion.trim() ? previos.descripcion : propuesta.descripcion,
        ingredientes,
        trazas: unir(previos.trazas, propuesta.trazas, alergenos),
        // Lo propuesto hay que revisarlo: la ficha vuelve a «sin revisar» si ha entrado algo nuevo.
        ficha_revisada: propuesta.ingredientes.length ? false : previos.ficha_revisada,
      }
    })
  }

  async function sugerir({ nombre = datos.nombre, imagen = foto.nueva } = {}) {
    if (!nombre.trim() && !imagen) return setSugerencia({ error: 'Escribe el nombre o añade una foto para que te proponga ingredientes.' })
    setSugerencia({ ocupado: true })
    try {
      const propuesta = await sugerirPlato({ nombre: nombre.trim() || undefined, imagen: imagen ?? undefined })
      aplicarSugerencia(propuesta)
      setSugerencia({ modo: propuesta.modo, plato: propuesta.plato_detectado })
    } catch (fallo) {
      setSugerencia({ error: mensajeDe(fallo, 'No se han podido proponer ingredientes. Añádelos a mano.') })
    }
  }

  async function elegirFoto(evento) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    try {
      const imagen = await reducirFoto(archivo)
      setFoto((previa) => ({ ...previa, nueva: imagen, quitar: false }))
      // Foto nueva y sin ingredientes todavía: se propone sola (con el nombre si ya está escrito).
      if (datos.ingredientes.length === 0) sugerir({ imagen })
    } catch (fallo) {
      setSugerencia({ error: fallo.message })
    }
  }

  // Plato nuevo: al terminar de escribir el nombre, si aún no hay ingredientes, también se propone.
  // Si se sale del nombre pulsando «Sugerir», ya lo hace ese botón: no se pide dos veces.
  function alSalirDelNombre(evento) {
    if (evento.relatedTarget?.dataset.sugerir !== undefined) return
    if (!plato && datos.ingredientes.length === 0 && datos.nombre.trim().length >= 3 && !sugerencia?.ocupado) sugerir()
  }

  async function enviar(evento) {
    evento.preventDefault()
    const precio = aCentimos(datos.precio)
    const coste = aCentimos(datos.coste)
    if (!Number.isFinite(precio) || precio < 0) return setError('Escribe el precio en euros, por ejemplo 12,50.')
    if (coste !== null && (!Number.isFinite(coste) || coste < 0)) return setError('Escribe el coste en euros o déjalo vacío.')
    setOcupado(true)
    setError(null)
    let guardado
    try {
      guardado = await guardarPlato({
        nombre: datos.nombre,
        categoria_id: Number(datos.categoria_id),
        precio_centimos: precio,
        coste_centimos: coste,
        descripcion: datos.descripcion,
        ingredientes: datos.ingredientes.map((i) => ({ nombre: i.nombre, alergenos: i.alergenos })),
        trazas: datos.trazas,
        ficha_revisada: datos.ficha_revisada,
        vegano: datos.vegano,
        vegetariano: datos.vegetariano,
      }, idGuardado)
      setIdGuardado(guardado.id)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido guardar el plato. Inténtalo de nuevo.'))
      setOcupado(false)
      return
    }
    try {
      if (foto.nueva) guardado = await subirFotoPlato(guardado.id, foto.nueva)
      else if (foto.quitar && foto.actual) guardado = await quitarFotoPlato(guardado.id)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'El plato se ha guardado, pero la foto no. Inténtalo de nuevo.'))
      setOcupado(false)
      return
    }
    alGuardado(guardado)
  }

  const hayIdea = Boolean(datos.nombre.trim() || foto.nueva)
  return (
    <Hoja titulo={plato ? `Editar ${plato.nombre}` : 'Nuevo plato'} alCerrar={alCerrar}>
      <form onSubmit={enviar} className="mt-3 space-y-4 pb-4">
        <section aria-label="Foto del plato" className="space-y-2">
          <h2 className="font-semibold">Foto</h2>
          <div className="flex flex-wrap items-center gap-3">
            {imagenVisible ? (
              <ImagenPlato imagen={imagenVisible} className="aspect-[4/3] w-40" perezosa={false} />
            ) : (
              <p className="grid aspect-[4/3] w-40 place-items-center rounded-xl border-2 border-dashed border-control p-2 text-center text-sm text-tinta-suave">
                Sin foto: se verá el dibujo
              </p>
            )}
            <div className="flex flex-col gap-2">
              <input type="file" accept="image/*" onChange={elegirFoto} className="sr-only" id="foto-plato" />
              <label htmlFor="foto-plato" className={`${botonSecundario} inline-flex w-auto! cursor-pointer items-center gap-2`}>
                <Camera aria-hidden="true" className="size-5" />
                {imagenVisible ? 'Cambiar foto' : 'Hacer o elegir foto'}
              </label>
              {imagenVisible && (
                <button type="button" onClick={() => setFoto((previa) => ({ ...previa, nueva: null, quitar: true }))} className={`${botonTexto} inline-flex items-center gap-1.5`}>
                  <Trash2 aria-hidden="true" className="size-4" />
                  Quitar foto
                </button>
              )}
            </div>
          </div>
        </section>

        <label className="block">
          <span className="font-semibold">Nombre</span>
          <input
            value={datos.nombre}
            onChange={(e) => cambiar({ nombre: e.target.value })}
            onBlur={alSalirDelNombre}
            required
            maxLength={60}
            className={`mt-1 ${campo}`}
          />
        </label>

        <div className="space-y-2 rounded-lg bg-boli-claro/60 p-3">
          <button type="button" data-sugerir disabled={!hayIdea || sugerencia?.ocupado} onClick={() => sugerir()} className={`${botonSecundario} inline-flex items-center justify-center gap-2`}>
            {sugerencia?.ocupado
              ? <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin" />
              : <WandSparkles aria-hidden="true" className="size-5" />}
            {sugerencia?.ocupado ? 'Pensando qué lleva…' : 'Sugerir ingredientes con IA'}
          </button>
          <p className="text-sm text-tinta-suave">
            Con la foto y el nombre te propone ingredientes, alérgenos y trazas. Es solo una propuesta: cámbiala, quita o añade lo que haga falta.
          </p>
          <div aria-live="polite">
            {sugerencia?.modo && (
              <p className="font-semibold">
                {AVISO_MODO[sugerencia.modo](sugerencia.plato)}
                {sugerencia.modo !== 'ninguno' && ' Revisa ingredientes y alérgenos antes de marcar la ficha como revisada.'}
              </p>
            )}
            {sugerencia?.error && <AvisoApp rol="status">{sugerencia.error}</AvisoApp>}
          </div>
        </div>

        <label className="block">
          <span className="font-semibold">Categoría</span>
          <select value={datos.categoria_id} onChange={(e) => cambiar({ categoria_id: e.target.value })} className={`mt-1 ${campo}`}>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="font-semibold">Precio (€)</span>
            <input value={datos.precio} onChange={(e) => cambiar({ precio: e.target.value })} required inputMode="decimal" placeholder="12,50" className={`mt-1 ${campo}`} />
          </label>
          <label className="block">
            <span className="font-semibold">Coste (€, opcional)</span>
            <input value={datos.coste} onChange={(e) => cambiar({ coste: e.target.value })} inputMode="decimal" placeholder="4,20" className={`mt-1 ${campo}`} />
          </label>
        </div>
        <p className="-mt-2 text-sm text-tinta-suave">Sin coste, el panel no puede calcular el margen de este plato.</p>
        <label className="block">
          <span className="font-semibold">Descripción</span>
          <input value={datos.descripcion} onChange={(e) => cambiar({ descripcion: e.target.value })} maxLength={200} className={`mt-1 ${campo}`} />
        </label>

        <section aria-label="Ingredientes" className="space-y-2">
          <h2 className="font-semibold">Ingredientes y sus alérgenos</h2>
          {datos.ingredientes.length === 0 && <p className="text-tinta-suave">Aún no hay ingredientes.</p>}
          {datos.ingredientes.map((ingrediente, i) => (
            <div key={i} className={`rounded-lg border-2 p-2 ${ingrediente.sugerido ? 'border-dashed border-boli bg-boli-claro/40' : 'border-linea'}`}>
              <div className="flex items-end gap-2">
                <label className="block min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    Ingrediente {i + 1}
                    {ingrediente.sugerido && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-boli px-1.5 py-0.5 text-xs font-bold text-white">
                        <WandSparkles aria-hidden="true" className="size-3" />
                        Sugerido
                      </span>
                    )}
                  </span>
                  <input
                    value={ingrediente.nombre}
                    onChange={(e) => cambiarIngrediente(i, { nombre: e.target.value })}
                    required
                    maxLength={60}
                    className={`mt-1 ${campo}`}
                  />
                </label>
                <button type="button" onClick={() => cambiar({ ingredientes: datos.ingredientes.toSpliced(i, 1) })} className={botonTexto}>
                  Quitar
                </button>
              </div>
              <details className="mt-1">
                <summary className="min-h-11 cursor-pointer content-center font-semibold text-boli">
                  Alérgenos: {ingrediente.alergenos.length ? nombresDe(ingrediente.alergenos, alergenos).join(', ') : 'ninguno marcado'}
                </summary>
                <Casillas
                  leyenda={`Alérgenos de ${ingrediente.nombre || 'este ingrediente'}`}
                  alergenos={alergenos}
                  marcados={ingrediente.alergenos}
                  alCambiar={(lista) => cambiarIngrediente(i, { alergenos: lista })}
                />
              </details>
            </div>
          ))}
          {datos.ingredientes.length < 30 && (
            <button
              type="button"
              onClick={() => cambiar({ ingredientes: [...datos.ingredientes, { nombre: '', alergenos: [] }] })}
              className={botonSecundario}
            >
              Añadir ingrediente
            </button>
          )}
        </section>

        <details>
          <summary className="min-h-11 cursor-pointer content-center font-semibold text-boli">
            Posibles trazas: {datos.trazas.length ? nombresDe(datos.trazas, alergenos).join(', ') : 'ninguna marcada'}
          </summary>
          <Casillas leyenda="Posibles trazas" alergenos={alergenos} marcados={datos.trazas} alCambiar={(trazas) => cambiar({ trazas })} />
        </details>

        <label className="flex items-start gap-3 rounded-lg bg-barra p-3">
          <input
            type="checkbox"
            className="mt-1 size-6 shrink-0 accent-boli"
            checked={datos.ficha_revisada}
            onChange={(e) => cambiar({ ficha_revisada: e.target.checked })}
          />
          <span>
            <span className="block font-semibold">Ficha revisada</span>
            <span className="text-sm text-tinta-suave">
              Márcala cuando ingredientes y alérgenos estén comprobados. Mientras no lo esté, el cliente verá «No consta, pregunta en cocina».
            </span>
          </span>
        </label>

        <section aria-label="Dieta" className="rounded-lg bg-barra p-3">
          <h2 className="font-semibold">Dieta (opcional)</h2>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <label className="flex min-h-11 items-center gap-2 font-semibold">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-boli"
                checked={datos.vegano}
                onChange={(e) => cambiar(e.target.checked ? { vegano: true, vegetariano: true } : { vegano: false })}
              />
              Vegano
            </label>
            <label className="flex min-h-11 items-center gap-2 font-semibold">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-boli"
                checked={datos.vegetariano}
                onChange={(e) => cambiar(e.target.checked ? { vegetariano: true } : { vegetariano: false, vegano: false })}
              />
              Vegetariano
            </label>
          </div>
          <p className="text-sm text-tinta-suave">
            Márcalo solo si lo has comprobado: el cliente verá el sello en la ficha del plato. Vegano implica vegetariano. Si no marcas nada, no se enseña sello.
          </p>
        </section>

        {error && <AvisoApp>{error}</AvisoApp>}
        <button disabled={ocupado} className={botonPrincipal}>{plato || idGuardado ? 'Guardar cambios' : 'Crear plato'}</button>
      </form>
    </Hoja>
  )
}
