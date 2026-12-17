import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import BotonTema from './BotonTema.jsx'

afterEach(() => {
  delete document.documentElement.dataset.tema
  localStorage.clear()
})

test('cambia entre claro y oscuro y lo recuerda', async () => {
  render(<BotonTema />)
  await userEvent.click(screen.getByRole('button', { name: 'Modo oscuro' }))
  expect(document.documentElement.dataset.tema).toBe('oscuro')
  expect(localStorage.getItem('comanda:tema')).toBe('oscuro')
  await userEvent.click(screen.getByRole('button', { name: 'Modo claro' }))
  expect(document.documentElement.dataset.tema).toBe('claro')
  expect(localStorage.getItem('comanda:tema')).toBe('claro')
})
