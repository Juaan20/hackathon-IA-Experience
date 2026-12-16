import { NotebookPen } from 'lucide-react'
import { nombresDe } from '../formato.js'

// Aviso ámbar de una línea con `revisar: true`. La nota literal se pinta siempre justo encima.
export default function LineaRevisar({ linea, alergenos, children }) {
  const corregidos = linea.detecciones.filter((d) => d.corregida).map((d) => d.alergeno)
  return (
    <div className="flex gap-3 rounded-md border-2 border-revisar-borde bg-revisar p-3 font-semibold text-tinta">
      <NotebookPen className="size-6 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1 wrap-anywhere">
        {linea.sin_entender && <p>Revisar la nota: no hemos entendido «{linea.sin_entender}»</p>}
        {corregidos.length > 0 && <p>El cliente dice que no es alergia: {nombresDe(corregidos, alergenos).join(', ')}</p>}
        {children}
      </div>
    </div>
  )
}
