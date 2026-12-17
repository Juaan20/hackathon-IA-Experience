import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, test } from 'vitest'
import Portada from './Portada.jsx'

const abrir = () => render(
  <MemoryRouter initialEntries={['/']}>
    <Routes>
      <Route path="/" element={<Portada />} />
      <Route path="/entrar" element={<p>Página para entrar</p>} />
    </Routes>
  </MemoryRouter>,
)

test('la portada presenta La Comanda con su mapa de locales', () => {
  abrir()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('A la mesa')
  expect(screen.getByText(/alérgenos a la vista/)).toBeVisible()
  expect(screen.queryByText(/desde casa/i)).not.toBeInTheDocument()
  expect(screen.getByRole('img', { name: /mapa.*300 locales/i })).toBeInTheDocument()
  expect(screen.getByText('Locales de ejemplo para la demo.')).toBeVisible()
})

test('todos los botones de entrada apuntan a /entrar', () => {
  abrir()
  const enlaces = screen.getAllByRole('link', { name: /entrar|acceso para locales/i })
  expect(enlaces.length).toBeGreaterThanOrEqual(3)
  for (const enlace of enlaces) expect(enlace).toHaveAttribute('href', '/entrar')
})
