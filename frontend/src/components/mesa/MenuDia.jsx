import { useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'
import { botonPrincipal } from '../../estilos.js'
import { euros } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import ImagenPlato from '../ImagenPlato.jsx'
import HojaCliente from './HojaCliente.jsx'
import { AvisoPlato, Pictogramas } from './AlergiasPlato.jsx'

export const MAX_MENUS = 5

// F33: tarjeta destacada arriba de la carta.
export function TarjetaMenu({ menu, enPedido, alElegir }) {
  const { t, tr } = useIdioma()
  const lleno = enPedido >= MAX_MENUS
  return (
    <section aria-labelledby="titulo-menu" className="mx-3 mt-5 overflow-hidden rounded-2xl bg-sol md:mx-0 md:mt-0">
      <div className="flex items-start gap-3 p-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-boli text-white" aria-hidden="true">
          <UtensilsCrossed className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="titulo-menu" className="titular text-titulo">{t.menuDia}</h2>
          <p className="mt-1 text-2xl font-bold tabular-nums text-boli">{euros(menu.precio_centimos)}</p>
          {menu.descripcion && <p className="mt-1 leading-snug">{tr(menu.descripcion)}</p>}
        </div>
      </div>
      <div className="border-t-2 border-dashed border-boli/40 p-3">
        <button type="button" disabled={lleno} onClick={alElegir} className={`${botonPrincipal} bg-cocina! text-cocina-texto! hover:bg-black! disabled:opacity-60`}>{t.elegirMenu}</button>
        {lleno && <p className="mt-2 text-center">{t.maxMenus}</p>}
      </div>
    </section>
  )
}

function Curso({ nombre, campo, ids, platos, eleccion, opcional, misAlergias, alergenos, alCambiar }) {
  const { t, tr } = useIdioma()
  const elegido = eleccion?.plato_id ?? null
  const opciones = ids.map((id) => platos.find((p) => p.id === id)).filter(Boolean)
  const radio = (valor) => ({
    type: 'radio',
    name: campo,
    className: 'size-5 shrink-0 accent-boli',
    checked: elegido === valor,
    onChange: () => alCambiar(valor === null ? null : { plato_id: valor, nota: eleccion?.nota ?? '' }),
  })
  const fila = 'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-linea px-3 py-2 transition-colors hover:bg-boli-claro/50 has-checked:border-boli has-checked:bg-boli-claro/60'
  return (
    <fieldset className="mt-5">
      <legend className="titular text-2xl">
        {nombre}
        {opcional && <span className="ml-2 font-sans text-base font-semibold text-tinta-suave">({t.opcional})</span>}
      </legend>
      <div className="mt-2 space-y-2">
        {opciones.map((plato) => (
          <label key={plato.id} className={`${fila} ${plato.agotado ? 'cursor-not-allowed opacity-60' : ''}`}>
            <input {...radio(plato.id)} disabled={Boolean(plato.agotado)} />
            <ImagenPlato imagen={plato.imagen} className="size-12" />
            <span className="min-w-0 flex-1 space-y-1">
              <span className={`block leading-tight font-bold ${plato.agotado ? 'line-through' : ''}`}>{tr(plato.nombre)}</span>
              {plato.agotado && <span className="inline-flex min-h-6 items-center rounded-md bg-tinta px-2 text-sm font-bold text-white">{t.agotado}</span>}
              <Pictogramas plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
              <AvisoPlato plato={plato} misAlergias={misAlergias} alergenos={alergenos} />
            </span>
          </label>
        ))}
        {opcional && (
          <label className={fila}>
            <input {...radio(null)} />
            <span className="font-bold">{t.sinPostre}</span>
          </label>
        )}
      </div>
      {elegido !== null && (
        <div className="mt-2">
          <label htmlFor={`nota-${campo}`} className="block font-semibold">{t.notaDe(nombre)}</label>
          <textarea
            id={`nota-${campo}`}
            maxLength={200}
            value={eleccion.nota}
            onChange={(e) => alCambiar({ ...eleccion, nota: e.target.value })}
            placeholder={t.notaEjemplo}
            className="mt-1 min-h-16 w-full rounded-lg border-2 border-control bg-papel p-2 font-boli text-nota text-boligrafo placeholder:text-tinta-suave"
          />
        </div>
      )}
    </fieldset>
  )
}

const limpia = (eleccion) => eleccion && { plato_id: eleccion.plato_id, nota: eleccion.nota.trim() }

// F33: elegir primero, segundo y postre (opcional), con nota por plato. `actual` llega al editar un menú ya pedido.
export function HojaMenu({ menu, platos, alergenos, misAlergias, actual, alGuardar, alCerrar }) {
  const { t, tr } = useIdioma()
  const [eleccion, setEleccion] = useState(() => actual ?? { primero: null, segundo: null, postre: null })
  const completo = eleccion.primero && eleccion.segundo
  const comun = { platos, misAlergias, alergenos }
  const cambiar = (campo) => (valor) => setEleccion((e) => ({ ...e, [campo]: valor }))

  return (
    <HojaCliente titulo={t.menuDia} alCerrar={alCerrar}>
      <p className="text-lg font-bold tabular-nums">{euros(menu.precio_centimos)}</p>
      {menu.descripcion && <p className="text-tinta-suave">{tr(menu.descripcion)}</p>}
      <form
        method="dialog"
        onSubmit={() => alGuardar({ primero: limpia(eleccion.primero), segundo: limpia(eleccion.segundo), postre: limpia(eleccion.postre) })}
      >
        <Curso nombre={t.primero} campo="primero" ids={menu.primeros} eleccion={eleccion.primero} alCambiar={cambiar('primero')} {...comun} />
        <Curso nombre={t.segundo} campo="segundo" ids={menu.segundos} eleccion={eleccion.segundo} alCambiar={cambiar('segundo')} {...comun} />
        {menu.postres?.length > 0 && (
          <Curso nombre={t.postre} campo="postre" opcional ids={menu.postres} eleccion={eleccion.postre} alCambiar={cambiar('postre')} {...comun} />
        )}
        <p className="mt-4 font-semibold">{t.consultaPersonal}</p>
        <div className="sticky bottom-0 mt-2 bg-papel py-3">
          <button disabled={!completo} className={botonPrincipal}>{actual ? t.guardar : t.anadirMenu}</button>
          {!completo && <p className="mt-1 text-center text-tinta-suave">{t.eligePrimeroYSegundo}</p>}
        </div>
      </form>
    </HojaCliente>
  )
}
