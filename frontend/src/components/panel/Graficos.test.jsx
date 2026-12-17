// Panel visual: cifras de hoy, gráfica de 28 días, media por día de la semana y reparto por categoría.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import Categorias from './Categorias.jsx'
import Cifras from './Cifras.jsx'
import GraficoSemana from './GraficoSemana.jsx'
import GraficoTendencia from './GraficoTendencia.jsx'
import { marcas, mediasPorDia } from './graficos.js'

// 28 días del 19/11 (jueves) al 16/12 (miércoles). Los martes venden 300 €; el resto, 100 €; hoy, 50 €.
const DIAS = Array.from({ length: 28 }, (_, i) => {
  const fecha = new Date(Date.UTC(2026, 10, 19 + i)).toISOString().slice(0, 10)
  const martes = new Date(`${fecha}T00:00:00Z`).getUTCDay() === 2
  const ventas = i === 27 ? 5000 : martes ? 30000 : 10000
  return { fecha, pedidos: i === 27 ? 2 : 10, ventas_centimos: ventas, margen_centimos: ventas / 2 }
})
const HOY = { fecha: '2026-12-16', pedidos: 2, ventas_centimos: 5000, margen_centimos: 2500, ultimas: [] }

test('marcas redondas que cubren el máximo', () => {
  expect(marcas(30000)).toEqual([0, 10000, 20000, 30000])
  expect(marcas(0)).toEqual([0, 100])
})

test('la media por día no cuenta hoy y va de lunes a domingo', () => {
  const medias = mediasPorDia(DIAS)
  expect(medias.map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 0])
  expect(medias.find((m) => m.n === 2)).toEqual({ n: 2, dias: 4, media: 30000 })
  expect(medias.find((m) => m.n === 3)).toEqual({ n: 3, dias: 3, media: 10000 })
})

test('las cifras de hoy comparan con el mismo día de la semana pasada', async () => {
  // Las cifras animan de 0 al valor en 900 ms: se deja terminar la animación.
  vi.useFakeTimers()
  render(<Cifras hoy={HOY} tendencia={{ dias: DIAS }} />)
  await act(() => vi.advanceTimersByTimeAsync(1000))
  const ventas = screen.getByText('Ventas sin IVA').parentElement
  expect(ventas).toHaveTextContent('50,00 €')
  expect(ventas).toHaveTextContent('El miércoles pasado100,00 €')
  expect(screen.getByText('Ticket medio').parentElement).toHaveTextContent('25,00 €')
  expect(screen.getByText('50 % de las ventas')).toBeVisible()
})

test('sin tendencia las cifras salen igual, sin comparación', () => {
  render(<Cifras hoy={{ ...HOY, pedidos: 0, ventas_centimos: 0, margen_centimos: 0 }} />)
  expect(screen.getByText('Ticket medio').parentElement).toHaveTextContent('—')
  expect(screen.queryByText(/pasado/)).not.toBeInTheDocument()
})

test('la gráfica de 28 días enseña la ventanita del día con el teclado y tiene su tabla', async () => {
  render(<GraficoTendencia dias={DIAS} />)
  const grafica = screen.getByRole('img', { name: /Gráfica de ventas y margen/ })
  grafica.focus()
  fireEvent.keyDown(grafica, { key: 'ArrowLeft' })
  expect(screen.getByRole('status')).toHaveTextContent('martes 15 dic300,00 €ventas150,00 €margen10 pedidos')
  fireEvent.keyDown(grafica, { key: 'End' })
  expect(screen.getByRole('status')).toHaveTextContent('(en curso)')

  await userEvent.click(screen.getByText('Ver los datos en una tabla'))
  const tabla = screen.getByRole('table', { name: 'Ventas y margen por día' })
  expect(within(tabla).getAllByRole('row')).toHaveLength(29)
})

test('qué día vendes más: resalta los martes', () => {
  render(<GraficoSemana dias={DIAS} />)
  expect(screen.getByText('los martes')).toBeVisible()
  fireEvent.focus(screen.getByRole('img', { name: /^Los lunes: 100,00\s€ de media$/ }))
  expect(screen.getByRole('status')).toHaveTextContent('100,00 €media de los lunes (4 días)')
})

test('ventas por categoría: % en cada parte y más de 4 se juntan en "Otras"', () => {
  const categorias = [
    { categoria_id: 2, nombre: 'Principales', ventas_centimos: 50000, margen_centimos: 0 },
    { categoria_id: 4, nombre: 'Bebidas', ventas_centimos: 20000, margen_centimos: 0 },
    { categoria_id: 1, nombre: 'Entrantes', ventas_centimos: 15000, margen_centimos: 0 },
    { categoria_id: 3, nombre: 'Postres', ventas_centimos: 10000, margen_centimos: 0 },
    { categoria_id: 7, nombre: 'Vinos', ventas_centimos: 5000, margen_centimos: 0 },
  ]
  render(<Categorias categorias={categorias} />)
  const partes = within(screen.getByRole('list', { name: 'Reparto de las ventas por categoría' })).getAllByRole('listitem')
  expect(partes.map((p) => p.getAttribute('aria-label').replaceAll('\u00a0', ' '))).toEqual([
    'Principales: 500,00 €, el 50 %', 'Bebidas: 200,00 €, el 20 %', 'Entrantes: 150,00 €, el 15 %', 'Otras: 150,00 €, el 15 %',
  ])
  expect(partes[0]).toHaveTextContent('50 %')
})
