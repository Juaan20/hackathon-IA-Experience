import { CircleAlert } from 'lucide-react'

// Errores de la app (conexión, formulario). Van en tinta: el rojo es solo para alergias.
export default function AvisoApp({ children, rol = 'alert' }) {
  return (
    <p role={rol} className="flex items-center gap-3 rounded-lg bg-tinta p-3 font-semibold text-white">
      <CircleAlert className="size-6 shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}
