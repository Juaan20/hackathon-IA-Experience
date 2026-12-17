import { useState } from 'react'
import { TriangleAlert, UtensilsCrossed } from 'lucide-react'
import { confirmarPedido, corregirPedido } from '../../api.js'
import { botonPrincipal, botonSecundario, botonTexto, etiquetaAlergia, etiquetaCambio } from '../../estilos.js'
import { euros, mensajeDe } from '../../formato.js'
import { useIdioma } from '../../idioma.js'
import AvisoApp from '../AvisoApp.jsx'
import LineaRevisar from '../LineaRevisar.jsx'
import NotaResaltada from '../NotaResaltada.jsx'
import { agruparLineas } from './lineas.js'

const avisoLleno = 'bg-alergia text-white'
const avisoSuave = 'border-2 border-alergia bg-alergia-claro text-alergia'

// Trazas y "no consta" no se ven igual que un ingrediente confirmado en la ficha.
function Avisos({ avisos }) {
  const { aviso } = useIdioma()
  const suave = (a) => a.tipo === 'trazas' || a.tipo === 'no_consta'
  return [[avisos.filter((a) => !suave(a)), avisoLleno], [avisos.filter(suave), avisoSuave]].map(([grupo, color]) =>
    grupo.length > 0 && (
      <div key={color} role="alert" className={`flex gap-3 rounded-lg p-4 text-lg font-bold ${color}`}>
        <TriangleAlert className="size-6 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-2 leading-snug">
          {grupo.map((a) => <p key={a.mensaje}>{aviso(a)}</p>)}
        </div>
      </div>
    ))
}

function Deteccion({ deteccion, nombre, marcada, ocupado, alCorregir }) {
  const { t } = useIdioma()
  return (
    <li className="flex flex-wrap items-center gap-x-2">
      {deteccion.corregida ? (
        <span className={`${etiquetaCambio} line-through`}>{nombre}</span>
      ) : (
        <span className={etiquetaAlergia}>
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {nombre}{deteccion.origen === 'ia' && t.loHaEntendidoIA}
        </span>
      )}
      {marcada ? (
        <span className="flex min-h-11 items-center px-2 text-tinta-suave">{t.marcadoEnLista}</span>
      ) : (
        <button type="button" disabled={ocupado} onClick={alCorregir} className={botonTexto}>
          {deteccion.corregida ? t.deshacer : t.noEsAlergia}
          <span className="sr-only">: {nombre}</span>
        </button>
      )}
    </li>
  )
}

// Nota, cambios, alergias detectadas y avisos de una línea.
function Detalle({ linea, borrador, alergenos, ocupado, alCorregir, alCambiarPlato }) {
  const { t, nombres } = useIdioma()
  return (
    <>
      {linea.nota && (
        <p className="mt-2 font-boli text-nota whitespace-pre-wrap text-boligrafo wrap-anywhere">
          <NotaResaltada nota={linea.nota} detecciones={linea.detecciones} />
        </p>
      )}
      <div className="mt-3 space-y-3 empty:hidden">
        {(linea.modificaciones.length > 0 || linea.detecciones.length > 0) && (
          <dl className="space-y-2">
            {linea.modificaciones.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-x-2">
                <dt className="w-20 text-tinta-suave">{t.cambios}</dt>
                <dd className="flex min-w-0 flex-wrap gap-2 wrap-anywhere">
                  {linea.modificaciones.map((m) => <span key={m} className={etiquetaCambio}>{m}</span>)}
                </dd>
              </div>
            )}
            {linea.detecciones.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-x-2">
                <dt className="w-20 text-tinta-suave">{t.alergias}</dt>
                <dd>
                  <ul className="space-y-1">
                    {linea.detecciones.map((d) => (
                      <Deteccion
                        key={d.alergeno}
                        deteccion={d}
                        nombre={nombres([d.alergeno], alergenos)[0]}
                        marcada={borrador.alergenos_marcados.includes(d.alergeno)}
                        ocupado={ocupado}
                        alCorregir={() => alCorregir(linea, d.alergeno)}
                      />
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        )}
        {linea.revisar && (
          <LineaRevisar linea={linea} alergenos={alergenos}>
            {linea.sin_entender && <p>{t.sinEntender}</p>}
          </LineaRevisar>
        )}
        {linea.avisos.length > 0 && (
          <>
            <Avisos avisos={linea.avisos} />
            <button type="button" disabled={ocupado} onClick={alCambiarPlato} className={botonSecundario}>{t.cambiarPlato}</button>
          </>
        )}
      </div>
    </>
  )
}

function Acciones({ nombre, ocupado, alEditar, alQuitar }) {
  const { t } = useIdioma()
  return (
    <div className="-ml-2 flex flex-wrap">
      <button type="button" disabled={ocupado} onClick={alEditar} className={botonTexto}>
        {t.editar}<span className="sr-only"> {nombre}</span>
      </button>
      <button type="button" disabled={ocupado} onClick={alQuitar} className={botonTexto}>
        {t.quitar}<span className="sr-only"> {nombre}</span>
      </button>
    </div>
  )
}

export default function Revision({
  borrador, errorBorrador, alergenos, platos, misAlergias, ocupado, setOcupado,
  alReintentar, alCorregido, alRecordar, alEnviado, alEditar, alQuitar, alCambiarPlato,
  alEditarMenu, alQuitarMenu, alSeguir,
}) {
  const { t, nombres, tr } = useIdioma()
  const [error, setError] = useState(null)

  if (!borrador) {
    return (
      <section className="hoja px-4 pt-5">
        <h1 className="titular text-titulo">{t.revisaTuPedido}</h1>
        {errorBorrador ? (
          <div className="mt-4 space-y-3">
            <AvisoApp>{errorBorrador}</AvisoApp>
            <button type="button" onClick={alReintentar} className={botonPrincipal}>{t.revisarDeNuevo}</button>
            <button type="button" onClick={alSeguir} className={botonSecundario}>{t.volverCarta}</button>
          </div>
        ) : (
          <div role="status" className="mt-4 space-y-3">
            <p className="text-tinta-suave">{t.leyendoNota}</p>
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
  const { sueltas, menus } = agruparLineas(borrador.lineas)
  const imagen = (id) => platos?.find((p) => p.id === id)?.imagen ?? '/platos/generico.svg'

  async function hacer(accion, porDefecto) {
    setOcupado(true)
    setError(null)
    try {
      await accion()
    } catch (fallo) {
      // Etapa 8: un borrador de hace más de 30 min se revisa otra vez (la ficha de un plato pudo cambiar).
      setError({ texto: mensajeDe(fallo, porDefecto), caducado: ['pedido_no_existe', 'borrador_caducado'].includes(fallo.codigo) })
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
  }, t.errorCambio)

  const enviar = () => hacer(
    async () => alEnviado(await confirmarPedido(borrador.codigo, borrador.requiere_aviso)),
    t.errorEnviar,
  )

  const comun = { borrador, alergenos, ocupado, alCorregir: corregir }

  return (
    <section className="hoja px-4 pt-5">
      <h1 className="titular text-titulo">{t.revisaTuPedido}</h1>

      {sueltas.map((linea, indice) => (
        <article key={linea.id} className="mt-4 border-t-2 border-dashed border-linea pt-4">
          <div className="flex gap-3">
            <img src={imagen(linea.plato_id)} alt="" width="64" height="64" className="size-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-3 text-lg leading-tight">
                <h2 className="min-w-0 font-bold">{linea.cantidad} × {tr(linea.nombre)}</h2>
                <p className="shrink-0 font-semibold tabular-nums">{euros(linea.cantidad * linea.precio_centimos)}</p>
              </div>
              <Acciones nombre={tr(linea.nombre)} ocupado={ocupado} alEditar={() => alEditar(indice)} alQuitar={() => alQuitar(indice)} />
            </div>
          </div>
          <Detalle linea={linea} {...comun} alCambiarPlato={() => alCambiarPlato(indice)} />
        </article>
      ))}

      {menus.map(({ cabecera, platos: delMenu }, indice) => (
        <article key={cabecera.id} className="mt-4 border-t-2 border-dashed border-linea pt-4">
          <div className="flex gap-3">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-boli-claro text-boli" aria-hidden="true">
              <UtensilsCrossed className="size-7" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-3 text-lg leading-tight">
                <h2 className="min-w-0 font-bold">{t.menuDia}</h2>
                <p className="shrink-0 font-semibold tabular-nums">{euros(cabecera.cantidad * cabecera.precio_centimos)}</p>
              </div>
              <Acciones nombre={t.menuDia} ocupado={ocupado} alEditar={() => alEditarMenu(indice)} alQuitar={() => alQuitarMenu(indice)} />
            </div>
          </div>
          <ul className="mt-2 space-y-3 border-l-4 border-boli-claro pl-3">
            {delMenu.map((linea) => (
              <li key={linea.id}>
                <div className="flex items-center gap-3">
                  <img src={imagen(linea.plato_id)} alt="" width="40" height="40" className="size-10 shrink-0" />
                  <h3 className="min-w-0 font-bold leading-tight">{tr(linea.nombre)}</h3>
                </div>
                <Detalle linea={linea} {...comun} alCambiarPlato={() => alEditarMenu(indice)} />
              </li>
            ))}
          </ul>
        </article>
      ))}

      <div className="mt-4 space-y-3 border-t-2 border-dashed border-linea pt-4">
        {porRecordar.length > 0 && (
          <button type="button" disabled={ocupado} onClick={() => alRecordar(porRecordar)} className={botonSecundario}>
            {t.recordar}
          </button>
        )}
        {recordadas.length > 0 && (
          <p role="status" className="font-semibold">{t.recordadas(nombres(recordadas, alergenos).join(', '))}</p>
        )}
        {sinIdentificar && <p className="font-semibold">{t.sinIdentificar}</p>}
        <p className="flex justify-between text-lg font-bold tabular-nums">
          <span>{t.total}</span>
          <span>{euros(borrador.total_centimos)}</span>
        </p>
        {error && <AvisoApp>{error.texto}</AvisoApp>}
        {error?.caducado ? (
          <button type="button" onClick={alReintentar} className={botonPrincipal}>{t.revisarDeNuevo}</button>
        ) : (
          <button type="button" disabled={ocupado} onClick={enviar} className={botonPrincipal}>
            {borrador.requiere_aviso ? t.enviarConAviso : t.enviarPedido}
          </button>
        )}
        <button type="button" disabled={ocupado} onClick={alSeguir} className={botonSecundario}>{t.anadirMas}</button>
      </div>
    </section>
  )
}
