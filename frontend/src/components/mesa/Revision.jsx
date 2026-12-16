import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { confirmarPedido, corregirPedido } from '../../api.js'
import { botonPrincipal, botonSecundario, botonTexto, etiquetaAlergia, etiquetaCambio } from '../../estilos.js'
import { euros, mensajeDe, nombresDe } from '../../formato.js'
import AvisoApp from '../AvisoApp.jsx'
import LineaRevisar from '../LineaRevisar.jsx'
import NotaResaltada from '../NotaResaltada.jsx'

const avisoLleno = 'bg-alergia text-white'
const avisoSuave = 'border-2 border-alergia bg-alergia-claro text-alergia'

// Trazas y "no consta" no se ven igual que un ingrediente confirmado en la ficha.
function Avisos({ avisos }) {
  const suave = (a) => a.tipo === 'trazas' || a.tipo === 'no_consta'
  return [[avisos.filter((a) => !suave(a)), avisoLleno], [avisos.filter(suave), avisoSuave]].map(([grupo, color]) =>
    grupo.length > 0 && (
      <div key={color} role="alert" className={`flex gap-3 rounded-lg p-4 text-lg font-bold ${color}`}>
        <TriangleAlert className="size-6 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-2 leading-snug">
          {grupo.map((a) => <p key={a.mensaje}>{a.mensaje}</p>)}
        </div>
      </div>
    ))
}

function Deteccion({ deteccion, nombre, marcada, ocupado, alCorregir }) {
  return (
    <li className="flex flex-wrap items-center gap-x-2">
      {deteccion.corregida ? (
        <span className={`${etiquetaCambio} line-through`}>{nombre}</span>
      ) : (
        <span className={etiquetaAlergia}>
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {nombre}{deteccion.origen === 'ia' && ' · Lo ha entendido la IA'}
        </span>
      )}
      {marcada ? (
        <span className="flex min-h-11 items-center px-2 text-tinta-suave">Marcado en tu lista</span>
      ) : (
        <button type="button" disabled={ocupado} onClick={alCorregir} className={botonTexto}>
          {deteccion.corregida ? 'Deshacer' : 'No es una alergia'}
          <span className="sr-only">: {nombre}</span>
        </button>
      )}
    </li>
  )
}

export default function Revision({
  borrador, errorBorrador, alergenos, platos, misAlergias, ocupado, setOcupado,
  alReintentar, alCorregido, alRecordar, alEnviado, alEditar, alQuitar, alCambiarPlato, alSeguir,
}) {
  const [error, setError] = useState(null)

  if (!borrador) {
    return (
      <section className="hoja px-4 pt-5">
        <h1 className="titular text-titulo">Revisa tu pedido</h1>
        {errorBorrador ? (
          <div className="mt-4 space-y-3">
            <AvisoApp>{errorBorrador}</AvisoApp>
            <button type="button" onClick={alReintentar} className={botonPrincipal}>Revisar de nuevo</button>
            <button type="button" onClick={alSeguir} className={botonSecundario}>Volver a la carta</button>
          </div>
        ) : (
          <div role="status" className="mt-4 space-y-3">
            <p className="text-tinta-suave">Leyendo tu nota y la ficha de cada plato</p>
            <div className="h-24 rounded-lg bg-linea motion-safe:animate-pulse" />
            <div className="h-16 rounded-lg bg-linea motion-safe:animate-pulse" />
          </div>
        )}
      </section>
    )
  }

  const detectadas = [...new Set(borrador.lineas.flatMap((l) => l.detecciones.filter((d) => !d.corregida).map((d) => d.alergeno)))]
  const porRecordar = detectadas.filter((c) => !misAlergias.includes(c))
  const recordadas = detectadas.filter((c) => misAlergias.includes(c) && !borrador.alergenos_marcados.includes(c))
  const sinIdentificar = borrador.lineas.some((l) => l.avisos.some((a) => a.tipo === 'alergia_sin_identificar'))

  async function hacer(accion, porDefecto) {
    setOcupado(true)
    setError(null)
    try {
      await accion()
    } catch (fallo) {
      setError({ texto: mensajeDe(fallo, porDefecto), caducado: fallo.codigo === 'pedido_no_existe' })
    } finally {
      setOcupado(false)
    }
  }

  // La API recibe la lista completa: las ya corregidas más la que se pulsa, o menos ella si se deshace.
  const corregir = (linea, alergeno) => hacer(async () => {
    const correcciones = borrador.lineas.flatMap((l) =>
      l.detecciones
        .filter((d) => d.corregida !== (l.id === linea.id && d.alergeno === alergeno))
        .map((d) => ({ linea_id: l.id, alergeno: d.alergeno })))
    alCorregido(await corregirPedido(borrador.codigo, correcciones))
  }, 'No se ha podido guardar el cambio. Inténtalo de nuevo.')

  const enviar = () => hacer(
    async () => alEnviado(await confirmarPedido(borrador.codigo, borrador.requiere_aviso)),
    'No se ha podido enviar el pedido. Inténtalo de nuevo.',
  )

  return (
    <section className="hoja px-4 pt-5">
      <h1 className="titular text-titulo">Revisa tu pedido</h1>

      {borrador.lineas.map((linea, indice) => (
        <article key={linea.id} className="mt-4 border-t-2 border-dashed border-linea pt-4">
          <div className="flex gap-3">
            <img src={platos?.find((p) => p.id === linea.plato_id)?.imagen ?? '/platos/generico.svg'} alt="" width="64" height="64" className="size-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-3 text-lg leading-tight">
                <h2 className="min-w-0 font-bold">{linea.cantidad} × {linea.nombre}</h2>
                <p className="shrink-0 font-semibold tabular-nums">{euros(linea.cantidad * linea.precio_centimos)}</p>
              </div>
              <div className="-ml-2 flex flex-wrap">
                <button type="button" disabled={ocupado} onClick={() => alEditar(indice)} className={botonTexto}>
                  Editar<span className="sr-only"> {linea.nombre}</span>
                </button>
                <button type="button" disabled={ocupado} onClick={() => alQuitar(indice)} className={botonTexto}>
                  Quitar<span className="sr-only"> {linea.nombre}</span>
                </button>
              </div>
            </div>
          </div>
          {linea.nota && (
            <p className="mt-2 font-boli text-nota whitespace-pre-wrap text-boli wrap-anywhere">
              <NotaResaltada nota={linea.nota} detecciones={linea.detecciones} />
            </p>
          )}
          <div className="mt-3 space-y-3">
            <dl className="space-y-2 empty:hidden">
              {linea.modificaciones.length > 0 && (
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <dt className="w-20 text-tinta-suave">Cambios</dt>
                  <dd className="flex min-w-0 flex-wrap gap-2 wrap-anywhere">
                    {linea.modificaciones.map((m) => <span key={m} className={etiquetaCambio}>{m}</span>)}
                  </dd>
                </div>
              )}
              {linea.detecciones.length > 0 && (
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <dt className="w-20 text-tinta-suave">Alergias</dt>
                  <dd>
                    <ul className="space-y-1">
                      {linea.detecciones.map((d) => (
                        <Deteccion
                          key={d.alergeno}
                          deteccion={d}
                          nombre={nombresDe([d.alergeno], alergenos)[0]}
                          marcada={borrador.alergenos_marcados.includes(d.alergeno)}
                          ocupado={ocupado}
                          alCorregir={() => corregir(linea, d.alergeno)}
                        />
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
            {linea.revisar && (
              <LineaRevisar linea={linea} alergenos={alergenos}>
                {linea.sin_entender && <p>No hemos entendido toda la nota. Llegará a cocina tal cual, para revisar</p>}
              </LineaRevisar>
            )}
            {linea.avisos.length > 0 && (
              <>
                <Avisos avisos={linea.avisos} />
                <button type="button" disabled={ocupado} onClick={() => alCambiarPlato(indice)} className={botonSecundario}>
                  Cambiar de plato
                </button>
              </>
            )}
          </div>
        </article>
      ))}

      <div className="mt-4 space-y-3 border-t-2 border-dashed border-linea pt-4">
        {porRecordar.length > 0 && (
          <button type="button" disabled={ocupado} onClick={() => alRecordar(porRecordar)} className={botonSecundario}>
            Recordar para las próximas rondas
          </button>
        )}
        {recordadas.length > 0 && (
          <p role="status" className="font-semibold">Recordadas en este móvil: {nombresDe(recordadas, alergenos).join(', ')}</p>
        )}
        {sinIdentificar && <p className="font-semibold">Esta alergia no se puede recordar. Escríbela en cada ronda</p>}
        <p className="flex justify-between text-lg font-bold tabular-nums">
          <span>Total</span>
          <span>{euros(borrador.total_centimos)}</span>
        </p>
        {error && <AvisoApp>{error.texto}</AvisoApp>}
        {error?.caducado ? (
          <button type="button" onClick={alReintentar} className={botonPrincipal}>Revisar de nuevo</button>
        ) : (
          <button type="button" disabled={ocupado} onClick={enviar} className={botonPrincipal}>
            {borrador.requiere_aviso ? 'Enviar con aviso a cocina' : 'Enviar pedido'}
          </button>
        )}
        <button type="button" disabled={ocupado} onClick={alSeguir} className={botonSecundario}>Añadir más platos</button>
      </div>
    </section>
  )
}
