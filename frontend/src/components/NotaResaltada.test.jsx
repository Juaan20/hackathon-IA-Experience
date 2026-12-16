import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import NotaResaltada from './NotaResaltada.jsx'

const NOTA = '<img src=x onerror=alert(1)> sin gambas'
const pintar = (corregida) =>
  render(<NotaResaltada nota={NOTA} detecciones={[{ alergeno: 'crustaceos', origen: 'diccionario', texto: 'gambas', inicio: 33, fin: 39, corregida }]} />).container

test('rodea la alergia detectada y pinta el HTML de la nota como texto', () => {
  const nota = pintar(false)
  expect(nota.querySelector('.rodeado')).toHaveTextContent('gambas')
  expect(nota.querySelector('img')).toBeNull()
  expect(nota.textContent).toBe(NOTA)
})

test('una detección corregida no se rodea', () => {
  const nota = pintar(true)
  expect(nota.querySelector('.rodeado')).toBeNull()
  expect(nota.textContent).toBe(NOTA)
})
