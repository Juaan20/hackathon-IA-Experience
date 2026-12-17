import { useEffect, useState } from 'react'
import { guardarMenuDia, leerMenuDia } from '../../api.js'
import { botonPrincipal, campo, etiquetaCambio } from '../../estilos.js'
import { euros, mensajeDe } from '../../formato.js'
import { useEnvio } from '../../usarEnvio.js'
import AvisoApp from '../AvisoApp.jsx'

const PLATOS_MENU = [['primeros', 'Primero', 'Primeros'], ['segundos', 'Segundo', 'Segundos'], ['postres', 'Postre', 'Postres']]
const aTexto = (centimos) => (centimos / 100).toFixed(2).replace('.', ',')
const aCentimos = (texto) => Math.round(Number(String(texto).trim().replace(',', '.')) * 100)

// F33: menú del día en «Mesas y carta → Carta». Precio, qué incluye, platos de primero, segundo y postre, y si sale en la carta.
export default function MenuDia({ carta }) {
  const [menu, setMenu] = useState(null)
  const [errorCarga, setErrorCarga] = useState(null)
  const [aviso, setAviso] = useState(null)
  const envio = useEnvio()

  useEffect(() => {
    leerMenuDia().then(
      (leido) => setMenu({ ...leido, precio: aTexto(leido.precio_centimos) }),
      (fallo) => setErrorCarga(mensajeDe(fallo, 'No se ha podido leer el menú del día.')),
    )
  }, [])

  if (!menu) {
    return errorCarga
      ? <AvisoApp>{errorCarga}</AvisoApp>
      : <div role="status" aria-label="Cargando el menú del día" className="h-32 rounded-lg bg-linea motion-safe:animate-pulse" />
  }

  const cambiar = (cambio) => setMenu((previo) => ({ ...previo, ...cambio }))
  const papelDe = (id) => PLATOS_MENU.find(([lista]) => menu[lista].includes(id))?.[0] ?? ''
  function ponerPapel(id, papel) {
    const listas = Object.fromEntries(PLATOS_MENU.map(([lista]) => [lista, menu[lista].filter((p) => p !== id)]))
    if (papel) listas[papel].push(id)
    cambiar(listas)
  }
  const nombreDe = (id) => carta.platos.find((p) => p.id === id)?.nombre ?? `Plato ${id}`

  function guardar(evento) {
    evento.preventDefault()
    setAviso(null)
    const precio_centimos = aCentimos(menu.precio)
    if (!Number.isFinite(precio_centimos) || precio_centimos < 100 || precio_centimos > 10_000) {
      return setAviso('Escribe el precio en euros, entre 1 y 100. Por ejemplo, 13,50.')
    }
    if (menu.activo && (menu.primeros.length === 0 || menu.segundos.length === 0)) {
      return setAviso('Para ofrecer el menú elige al menos un primero y un segundo.')
    }
    const datos = {
      activo: menu.activo, precio_centimos, descripcion: menu.descripcion.trim(),
      primeros: menu.primeros, segundos: menu.segundos, postres: menu.postres,
    }
    envio.enviar(async () => {
      const guardado = await guardarMenuDia(datos)
      setMenu({ ...guardado, precio: aTexto(guardado.precio_centimos) })
    }, menu.activo ? 'Menú del día guardado. Ya sale arriba de la carta.' : 'Guardado. El menú no sale en la carta mientras esté desactivado.')
  }

  const resumen = PLATOS_MENU.map(([lista, , plural]) => `${menu[lista].length} ${plural.toLowerCase()}`).join(', ')
  return (
    <form onSubmit={guardar} aria-labelledby="titulo-menu-dia" className="space-y-4 rounded-lg border-2 border-boli bg-papel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titulo-menu-dia" className="titular text-2xl">Menú del día</h2>
        <p className={etiquetaCambio}>{menu.activo ? `En la carta · ${euros(menu.precio_centimos)}` : 'No sale en la carta'}</p>
      </div>

      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" checked={menu.activo} onChange={(e) => cambiar({ activo: e.target.checked })} className="size-6 shrink-0 accent-boli" />
        Ofrecer el menú del día en la carta
      </label>

      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="block">
          <span className="font-semibold">Precio del menú (€)</span>
          <input value={menu.precio} onChange={(e) => cambiar({ precio: e.target.value })} required inputMode="decimal" placeholder="13,50" className={`mt-1 ${campo}`} />
        </label>
        <label className="block">
          <span className="font-semibold">Qué incluye</span>
          <input
            value={menu.descripcion}
            onChange={(e) => cambiar({ descripcion: e.target.value })}
            maxLength={120}
            placeholder="Pan, bebida y postre o café"
            className={`mt-1 ${campo}`}
          />
        </label>
      </div>

      <dl className="grid gap-2 sm:grid-cols-3">
        {PLATOS_MENU.map(([lista, , plural]) => (
          <div key={lista} className="rounded-lg bg-barra p-3">
            <dt className="font-semibold">{plural}</dt>
            <dd className="text-tinta-suave">{menu[lista].length ? menu[lista].map(nombreDe).join(', ') : 'Ninguno'}</dd>
          </div>
        ))}
      </dl>

      <details className="rounded-lg border-2 border-linea">
        <summary className="flex min-h-12 cursor-pointer items-center px-3 font-semibold text-boli">
          Elegir los platos del menú ({resumen})
        </summary>
        <div className="space-y-4 px-3 pb-3">
          {carta.categorias.map((categoria) => {
            const platos = carta.platos.filter((p) => p.categoria_id === categoria.id)
            if (platos.length === 0) return null
            return (
              <fieldset key={categoria.id}>
                <legend className="titular text-xl">{categoria.nombre}</legend>
                <ul className="mt-1 divide-y divide-linea">
                  {platos.map((plato) => (
                    <li key={plato.id}>
                      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-1">
                        <span className="min-w-0">{plato.nombre}</span>
                        <select
                          aria-label={`${plato.nombre}: en el menú como`}
                          value={papelDe(plato.id)}
                          onChange={(e) => ponerPapel(plato.id, e.target.value)}
                          className="min-h-11 rounded-lg border-2 border-control bg-papel px-2"
                        >
                          <option value="">No entra</option>
                          {PLATOS_MENU.map(([lista, singular]) => <option key={lista} value={lista}>{singular}</option>)}
                        </select>
                      </div>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )
          })}
        </div>
      </details>

      {aviso && <AvisoApp>{aviso}</AvisoApp>}
      {envio.error && <AvisoApp>{envio.error}</AvisoApp>}
      {envio.hecho && <p role="status" className="font-semibold text-exito">{envio.hecho}</p>}
      <button disabled={envio.ocupado} className={`${botonPrincipal} sm:w-auto!`}>Guardar el menú</button>
    </form>
  )
}
