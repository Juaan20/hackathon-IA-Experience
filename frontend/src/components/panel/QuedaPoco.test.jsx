import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { marcarAgotado } from '../../api.js'
import QuedaPoco, { UMBRAL_QUEDA_POCO } from './QuedaPoco.jsx'

vi.mock('../../api.js')

const lentejas = (vendidas, extra) => ({ plato_id: 7, nombre: 'Lentejas', agotado: false, prevision: 100, vendidas, ...extra })

test('el umbral es del 80 %', () => {
  expect(UMBRAL_QUEDA_POCO).toBe(80)
})

test('al 79 % de la previsión no avisa', () => {
  render(<QuedaPoco platos={[lentejas(79)]} />)
  expect(screen.queryByRole('region', { name: 'Queda poco' })).not.toBeInTheDocument()
})

test.each([
  ['al 80 %', 80, 'Queda poco de Lentejas', 'Vendidas 80 de 100 previstas'],
  ['al 100 %', 100, 'Queda poco de Lentejas', 'Vendidas 100 de 100 previstas'],
  ['por encima de la previsión', 101, 'Previsión superada: Lentejas', 'Vendidas 101 de 100 previstas'],
])('%s avisa', (_, vendidas, aviso, cifras) => {
  render(<QuedaPoco platos={[lentejas(vendidas)]} />)
  const bloque = screen.getByRole('region', { name: 'Queda poco' })
  expect(bloque).toHaveTextContent(aviso)
  expect(bloque).toHaveTextContent(cifras)
})

test('el botón de agotado del aviso marca el plato con la misma API que la carta', async () => {
  marcarAgotado.mockResolvedValue({ id: 7, agotado: true })
  render(<QuedaPoco platos={[lentejas(90)]} />)

  const boton = screen.getByRole('button', { name: 'Agotado: Lentejas' })
  expect(boton).toHaveAttribute('aria-pressed', 'false')
  await userEvent.click(boton)
  expect(marcarAgotado).toHaveBeenCalledExactlyOnceWith(7, true)
  expect(boton).toHaveAttribute('aria-pressed', 'true')
})

test('tras marcarlo aquí, si luego lo quitan desde la carta, manda lo que dice el servidor', async () => {
  marcarAgotado.mockResolvedValue({ id: 7, agotado: true })
  const { rerender } = render(<QuedaPoco platos={[lentejas(90)]} />)
  await userEvent.click(screen.getByRole('button', { name: 'Agotado: Lentejas' }))

  rerender(<QuedaPoco platos={[lentejas(90, { agotado: true })]} />) // la consulta trae el cambio
  expect(screen.getByRole('button', { name: 'Agotado: Lentejas' })).toHaveAttribute('aria-pressed', 'true')
  rerender(<QuedaPoco platos={[lentejas(90, { agotado: false })]} />) // alguien lo quita desde la carta
  expect(screen.getByRole('button', { name: 'Agotado: Lentejas' })).toHaveAttribute('aria-pressed', 'false')
})
