import { botonPrincipal } from '../../estilos.js'
import Hoja from '../Hoja.jsx'

export default function HojaAlergias({ alergenos, marcadas, alCambiar, alCerrar }) {
  return (
    <Hoja titulo="Mis alergias" alCerrar={alCerrar}>
      <form method="dialog">
        <fieldset>
          <legend className="text-tinta-suave">Se aplican a todos los platos de la ronda y se guardan en este móvil.</legend>
          <div className="mt-3 grid gap-x-3 min-[26rem]:grid-cols-2">
            {alergenos.map(({ codigo, nombre }) => (
              <label key={codigo} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-lg font-semibold hover:bg-boli-claro has-checked:bg-boli-claro">
                <input
                  type="checkbox"
                  className="size-6 shrink-0 accent-boli"
                  checked={marcadas.includes(codigo)}
                  onChange={(e) => alCambiar(e.target.checked ? [...marcadas, codigo] : marcadas.filter((c) => c !== codigo))}
                />
                {nombre}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="sticky bottom-0 bg-papel py-3">
          <button className={botonPrincipal}>Hecho</button>
        </div>
      </form>
    </Hoja>
  )
}
