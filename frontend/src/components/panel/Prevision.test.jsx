import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { leerPrevision } from '../../api.js'
import Prevision from './Prevision.jsx'

vi.mock('../../api.js')

const previsionCon = (platos) => ({
  fecha: '2026-12-17', dia_semana: 4, fechas_usadas: ['2026-12-10', '2026-12-03', '2026-11-26', '2026-11-19'], platos,
})
const plato = (extra) => ({ plato_id: 1, nombre: 'Lentejas', unidades: [3, 0, 5, 2], media: 2.5, preparar: 3, minimo: 0, maximo: 5, tiene_historia: true, agotado: false, ...extra })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime('2026-12-16T10:00:00Z')
})
afterEach(() => vi.useRealTimers())

test('Preparar mañana: plato, unidades previstas, media con un decimal y rango de los cuatro días', async () => {
  leerPrevision.mockResolvedValue(previsionCon([plato(), plato({ plato_id: 2, nombre: 'Flan', unidades: [4, 4, 4, 4], media: 4, preparar: 4, minimo: 4, maximo: 4 })]))
  render(<Prevision />)

  const tarjeta = screen.getByRole('region', { name: 'Preparar mañana' })
  expect(within(tarjeta).getByLabelText('Para qué día')).toHaveValue('2026-12-17')
  expect(await within(tarjeta).findByRole('row', { name: /^Lentejas ?Entre 0 y 5 · vendidas 3, 0, 5 y 2 ?3 ?media 2,5$/ })).toBeVisible()
  expect(within(tarjeta).getByRole('row', { name: /^Flan ?4 cada día · vendidas 4, 4, 4 y 4 ?4 ?media 4,0$/ })).toBeVisible()
  expect(tarjeta).not.toHaveTextContent('sin datos para prever')
})

test('sin historia no se enseña un cero: el plato sale como «Sin datos»', async () => {
  leerPrevision.mockResolvedValue(previsionCon([plato({ unidades: [0, 0, 0, 0], media: 0, preparar: 0, minimo: 0, maximo: 0, tiene_historia: false })]))
  render(<Prevision />)

  const tarjeta = screen.getByRole('region', { name: 'Preparar mañana' })
  const fila = await within(tarjeta).findByRole('row', { name: /^Lentejas ?Sin datos ?Sin datos$/ })
  expect(fila).not.toHaveTextContent('0')
  expect(tarjeta).toHaveTextContent('No hubo pedidos en esas fechas: sin datos para prever.')
})
