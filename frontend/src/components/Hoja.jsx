import { useEffect, useId, useRef } from 'react'
import { botonTexto } from '../estilos.js'

// Hoja modal. Se cierra con Escape, con "Cerrar" o con cualquier <form method="dialog"> de dentro.
export default function Hoja({ titulo, alCerrar, children }) {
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
      className="m-auto mb-0 max-h-[92dvh] w-full max-w-lg rounded-t-lg bg-papel px-4 pt-4 text-base text-tinta backdrop:bg-tinta/60 sm:mb-auto sm:rounded-lg"
    >
      <form method="dialog" className="flex items-start justify-between gap-3">
        <h1 id={id} className="titular min-w-0 text-titulo">{titulo}</h1>
        <button className={botonTexto}>Cerrar</button>
      </form>
      {children}
    </dialog>
  )
}
