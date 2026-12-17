import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

// Modo claro u oscuro de toda la app. Se guarda en este dispositivo; public/tema.js lo aplica al cargar, antes de pintar.
export default function BotonTema({ className = '', oscuroTexto = 'Modo oscuro', claroTexto = 'Modo claro' }) {
  const raiz = document.documentElement
  const [oscuro, setOscuro] = useState(raiz.dataset.tema === 'oscuro')
  const texto = oscuro ? claroTexto : oscuroTexto
  const Icono = oscuro ? Sun : Moon

  function cambiar() {
    const tema = oscuro ? 'claro' : 'oscuro'
    raiz.dataset.tema = tema
    setOscuro(!oscuro)
    try {
      localStorage.setItem('comanda:tema', tema)
    } catch {
      // Sin almacenamiento (navegación privada): vale hasta recargar.
    }
  }

  return (
    <button type="button" onClick={cambiar} aria-label={texto} title={texto} className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${className}`}>
      <Icono aria-hidden="true" className="size-5" />
    </button>
  )
}
