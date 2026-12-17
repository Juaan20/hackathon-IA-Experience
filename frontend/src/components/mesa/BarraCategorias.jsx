import { useEffect, useRef, useState } from 'react'
import { useIdioma } from '../../idioma.js'

const chip = 'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 font-semibold transition-[background-color,color,box-shadow] duration-200'

// F30: categorías fijas arriba; la que se está viendo queda resaltada mientras se baja.
export default function BarraCategorias({ categorias }) {
  const { t, tr } = useIdioma()
  const [activa, setActiva] = useState(categorias[0]?.id ?? null)
  const barra = useRef(null)

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined
    const visibles = new Map()
    // Cuenta como «activa» la primera sección que cruza la franja de debajo de la barra fija.
    const observador = new IntersectionObserver((entradas) => {
      for (const e of entradas) visibles.set(e.target.dataset.categoria, e.isIntersecting)
      const primera = categorias.find((c) => visibles.get(String(c.id)))
      if (primera) setActiva(primera.id)
    }, { rootMargin: '-140px 0px -55% 0px' })
    for (const c of categorias) {
      const seccion = document.getElementById(`categoria-${c.id}`)
      if (seccion) observador.observe(seccion)
    }
    return () => observador.disconnect()
  }, [categorias])

  // La categoría activa se ve siempre dentro de la barra, aunque haya que desplazarla de lado.
  useEffect(() => {
    const enlace = barra.current?.querySelector(`[data-chip="${activa}"]`)
    if (!enlace || !barra.current.scrollTo) return
    const { offsetLeft, offsetWidth } = enlace
    barra.current.scrollTo({ left: offsetLeft - (barra.current.clientWidth - offsetWidth) / 2, behavior: 'smooth' })
  }, [activa])

  return (
    <nav ref={barra} aria-label={t.categorias} className="flex gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
      {categorias.map(({ id, nombre }) => (
        <a
          key={id}
          href={`#categoria-${id}`}
          data-chip={id}
          aria-current={id === activa ? 'true' : undefined}
          onClick={() => setActiva(id)}
          className={`${chip} ${id === activa ? 'bg-boli text-white shadow-[0_6px_16px_-6px_rgb(31_63_191/0.7)]' : 'bg-papel text-tinta shadow-[0_1px_2px_rgb(22_33_61/0.08)] ring-1 ring-linea/60 hover:bg-boli-claro'}`}
        >
          {tr(nombre)}
        </a>
      ))}
    </nav>
  )
}
