import { useState } from 'react'
import { guardarPlato } from '../../api.js'
import { botonPrincipal, botonSecundario, botonTexto, campo } from '../../estilos.js'
import { mensajeDe, nombresDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'
import Hoja from '../Hoja.jsx'

const aTexto = (centimos) => (centimos == null ? '' : (centimos / 100).toFixed(2).replace('.', ','))
// "16,50" o "16.50" → 1650. Vacío → null. Lo demás, NaN (lo rechaza el formulario).
const aCentimos = (texto) => (texto.trim() === '' ? null : Math.round(Number(texto.trim().replace(',', '.')) * 100))
const cambiarEn = (lista, codigo, marcado) => (marcado ? [...lista, codigo] : lista.filter((c) => c !== codigo))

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
  }))
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const cambiar = (campoNuevo) => setDatos((previos) => ({ ...previos, ...campoNuevo }))
  const cambiarIngrediente = (i, cambio) =>
    cambiar({ ingredientes: datos.ingredientes.with(i, { ...datos.ingredientes[i], ...cambio }) })

  async function enviar(evento) {
    evento.preventDefault()
    const precio = aCentimos(datos.precio)
    const coste = aCentimos(datos.coste)
    if (!Number.isFinite(precio) || precio < 0) return setError('Escribe el precio en euros, por ejemplo 12,50.')
    if (coste !== null && (!Number.isFinite(coste) || coste < 0)) return setError('Escribe el coste en euros o déjalo vacío.')
    setOcupado(true)
    setError(null)
    try {
      const guardado = await guardarPlato({
        nombre: datos.nombre,
        categoria_id: Number(datos.categoria_id),
        precio_centimos: precio,
        coste_centimos: coste,
        descripcion: datos.descripcion,
        ingredientes: datos.ingredientes.map((i) => ({ nombre: i.nombre, alergenos: i.alergenos })),
        trazas: datos.trazas,
        ficha_revisada: datos.ficha_revisada,
      }, plato?.id ?? null)
      alGuardado(guardado)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido guardar el plato. Inténtalo de nuevo.'))
      setOcupado(false)
    }
  }

  return (
    <Hoja titulo={plato ? `Editar ${plato.nombre}` : 'Nuevo plato'} alCerrar={alCerrar}>
      <form onSubmit={enviar} className="mt-3 space-y-4 pb-4">
        <label className="block">
          <span className="font-semibold">Nombre</span>
          <input value={datos.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} required maxLength={60} className={`mt-1 ${campo}`} />
        </label>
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
            <div key={i} className="rounded-lg border-2 border-linea p-2">
              <div className="flex items-end gap-2">
                <label className="block min-w-0 flex-1">
                  <span className="text-sm font-semibold">Ingrediente {i + 1}</span>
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

        {error && <AvisoApp>{error}</AvisoApp>}
        <button disabled={ocupado} className={botonPrincipal}>{plato ? 'Guardar cambios' : 'Crear plato'}</button>
      </form>
    </Hoja>
  )
}
