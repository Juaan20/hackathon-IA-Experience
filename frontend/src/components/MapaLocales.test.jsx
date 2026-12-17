import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import MapaLocales from './MapaLocales.jsx'
import { LOCALES } from './mapaDatos.js'

test('el mapa pinta 300 locales', () => {
  render(<MapaLocales />)
  expect(LOCALES).toHaveLength(300)
  expect(screen.getByRole('img', { name: /300 locales/ }).querySelectorAll('circle')).toHaveLength(300)
})
