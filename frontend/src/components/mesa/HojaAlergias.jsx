import { botonPrincipal } from '../../estilos.js'
import { useIdioma } from '../../idioma.js'
import AlergenoIcono from '../AlergenoIcono.jsx'
import HojaCliente from './HojaCliente.jsx'

export default function HojaAlergias({ alergenos, marcadas, alCambiar, alCerrar }) {
  const { t, nombres } = useIdioma()
  return (
    <HojaCliente titulo={t.tituloAlergias} alCerrar={alCerrar}>
      <form method="dialog">
        <fieldset>
          <legend className="text-tinta-suave">{t.alergiasAyuda}</legend>
          <div className="mt-3 grid gap-1.5 min-[26rem]:grid-cols-2">
            {alergenos.map(({ codigo }) => {
              const nombre = nombres([codigo], alergenos)[0]
              return (
                <label
                  key={codigo}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-transparent px-2 text-lg font-semibold transition-colors hover:bg-boli-claro has-checked:border-alergia has-checked:bg-alergia-claro"
                >
                  <input
                    type="checkbox"
                    className="size-6 shrink-0 accent-alergia"
                    checked={marcadas.includes(codigo)}
                    onChange={(e) => alCambiar(e.target.checked ? [...marcadas, codigo] : marcadas.filter((c) => c !== codigo))}
                  />
                  <AlergenoIcono codigo={codigo} nombre={nombre} decorativo />
                  <span className="first-letter:uppercase">{nombre}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
        <div className="sticky bottom-0 bg-papel py-3">
          <button className={botonPrincipal}>{t.hecho}</button>
        </div>
      </form>
    </HojaCliente>
  )
}
