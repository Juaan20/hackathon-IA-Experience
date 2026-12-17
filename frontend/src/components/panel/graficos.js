// Utilidades de las gráficas del panel (dataviz): escalas, anchura del contenedor y formatos cortos.
import { useEffect, useRef, useState } from 'react'

export const SERIES = ['var(--color-serie-1)', 'var(--color-serie-2)', 'var(--color-serie-3)', 'var(--color-serie-4)']
// Texto dentro de un bloque de color: blanco sobre los oscuros, marrón muy oscuro sobre los claros.
export const TEXTO_SOBRE = ['#ffffff', '#2e1b19', '#140b0a', '#ffffff']

const formatoEurosCortos = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const formatoCompacto = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 })
const formatoFechaCorta = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const formatoSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' })

export const eurosCortos = (centimos) => formatoEurosCortos.format(centimos / 100)
/** Marca de eje: completa por debajo de 10 000 €, compacta por encima (un solo estilo por eje). */
export const eurosEje = (centimos, tope) => (tope >= 1_000_000 ? formatoCompacto : formatoEurosCortos).format(centimos / 100)
export const fechaCorta = (fecha) => formatoFechaCorta.format(new Date(fecha))
export const diaDeLaSemana = (fecha) => formatoSemana.format(new Date(fecha))

/** Marcas redondas de 0 al primer múltiplo de un paso "bonito" que cubre `maximo`. */
export function marcas(maximo, cuantas = 4) {
  if (!(maximo > 0)) return [0, 100]
  const bruto = maximo / cuantas
  const magnitud = 10 ** Math.floor(Math.log10(bruto))
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * magnitud).find((p) => p >= bruto)
  return Array.from({ length: Math.ceil(maximo / paso) + 1 }, (_, i) => i * paso)
}

/** Anchura del contenedor en píxeles, para dibujar el SVG sin deformar el texto. */
export function useAncho(inicial = 640) {
  const ref = useRef(null)
  const [ancho, setAncho] = useState(inicial)
  useEffect(() => {
    const elemento = ref.current
    if (!elemento || typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(([entrada]) => setAncho(Math.round(entrada.contentRect.width)))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return [ref, ancho]
}

/** Media de ventas de cada día de la semana, de lunes a domingo, sin contar hoy (el último, aún en curso). */
export function mediasPorDia(dias) {
  const completos = dias.slice(0, -1)
  return [1, 2, 3, 4, 5, 6, 0].map((n) => {
    const suyos = completos.filter((d) => new Date(`${d.fecha}T00:00:00Z`).getUTCDay() === n)
    const total = suyos.reduce((t, d) => t + d.ventas_centimos, 0)
    return { n, dias: suyos.length, media: suyos.length ? Math.round(total / suyos.length) : 0 }
  })
}
