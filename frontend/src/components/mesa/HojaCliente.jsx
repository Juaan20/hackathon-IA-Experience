import { useEffect, useId, useRef } from 'react'
import { botonTexto } from '../../estilos.js'
import { useIdioma } from '../../idioma.js'

// Como components/Hoja.jsx, pero con «Cerrar» traducido (F35). Se cierra con Escape, con «Cerrar»
// o con cualquier <form method="dialog"> de dentro.
export default function HojaCliente({ titulo, alCerrar, children }) {
  const { t } = useIdioma()
  const dialogo = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={id}
      onClose={alCerrar}
      className="m-auto mb-0 max-h-[92dvh] w-full max-w-lg rounded-t-2xl bg-papel px-4 pt-4 text-base text-tinta backdrop:bg-tinta/60 sm:mb-auto sm:rounded-2xl"
    >
      <form method="dialog" className="flex items-start justify-between gap-3">
        <h1 id={id} className="titular min-w-0 pt-1 text-titulo">{titulo}</h1>
        <button className={botonTexto}>{t.cerrar}</button>
      </form>
      {children}
    </dialog>
  )
}
