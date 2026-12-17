import { botonPrincipal } from '../../estilos.js'
import { useIdioma } from '../../idioma.js'
import DietaIcono from '../DietaIcono.jsx'
import { choqueConVegano } from './choqueDieta.js'
import HojaCliente from './HojaCliente.jsx'

const OPCIONES = [['vegano', 'vegano'], ['vegetariano', 'vegetariano']]

// Selección de dieta del cliente: vegano o vegetariano (independiente de «Mis alergias»).
export default function HojaDieta({ dieta, marcadas = [], alergenos = [], alCambiar, alCerrar }) {
  const { t, nombres, unir } = useIdioma()
  const choque = choqueConVegano(dieta, marcadas)
  const fila = 'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-transparent px-2 text-lg font-semibold transition-colors hover:bg-boli-claro has-checked:border-boli has-checked:bg-boli-claro'

  return (
    <HojaCliente titulo={t.dietaTitulo} alCerrar={alCerrar}>
      <form method="dialog">
        <fieldset>
          <legend className="text-tinta-suave">{t.dietaAyuda}</legend>
          <div className="mt-3 space-y-2">
            {OPCIONES.map(([codigo, clave]) => (
              <label key={codigo} className={fila}>
                <input
                  type="radio"
                  name="dieta"
                  className="size-5 shrink-0 accent-boli"
                  checked={dieta === codigo}
                  onChange={() => alCambiar(codigo)}
                />
                <DietaIcono codigo={codigo} nombre={t[clave]} tamano="sm" decorativo />
                <span>{t[clave]}</span>
              </label>
            ))}
            <label className={fila}>
              <input
                type="radio"
                name="dieta"
                className="size-5 shrink-0 accent-boli"
                checked={!dieta}
                onChange={() => alCambiar(null)}
              />
              <span>{t.sinDieta}</span>
            </label>
          </div>
        </fieldset>
        {choque.length > 0 && (
          <p className="mt-3 rounded-xl border-2 border-revisar-borde bg-revisar p-3 text-sm font-semibold">
            {t.choqueDieta(t.vegano, unir(nombres(choque, alergenos)))}
          </p>
        )}
        <p className="mt-4 text-sm text-tinta-suave">{t.dietaAviso}</p>
        <div className="sticky bottom-0 mt-2 bg-papel py-3">
          <button className={botonPrincipal}>{t.hecho}</button>
        </div>
      </form>
    </HojaCliente>
  )
}
