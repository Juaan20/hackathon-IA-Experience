import { TriangleAlert } from 'lucide-react'
import { etiquetaAlergia, etiquetaCambio } from '../../estilos.js'
import { nombresDe } from '../../formato.js'

export default function Cabecera({ restaurante, mesa, sinIA, misAlergias, alergenos, ocupado, alAbrirAlergias }) {
  return (
    <header className="px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="titular text-2xl">{restaurante}</p>
        <p className="text-base font-semibold">Mesa {mesa}</p>
        <button
          type="button"
          disabled={!alergenos || ocupado}
          onClick={alAbrirAlergias}
          className="min-h-11 rounded-lg border-2 border-control bg-papel px-3 font-semibold hover:bg-boli-claro"
        >
          Mis alergias: {misAlergias.length}
        </button>
      </div>
      {(sinIA || misAlergias.length > 0) && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {sinIA && <li className={etiquetaCambio}>Modo sin IA</li>}
          {nombresDe(misAlergias, alergenos).map((nombre) => (
            <li key={nombre} className={etiquetaAlergia}>
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {nombre}
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}
