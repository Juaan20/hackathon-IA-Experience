import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { cambiarEstado, hayClave, leerCarta, leerCocina, marcarAvisoVisto } from '../api.js'
import { ARROZ, CARTA, enviado, POLLO, visto } from '../datosPrueba.js'
import Cocina from './Cocina.jsx'

vi.mock('../api.js')

beforeEach(() => {
  hayClave.mockReturnValue(true)
  leerCarta.mockResolvedValue(CARTA)
})

async function abrirCocina(...pedidos) {
  leerCocina.mockResolvedValue({ pedidos })
  render(<Cocina />)
  await screen.findAllByRole('article')
}
const boton = (name) => screen.queryByRole('button', { name })
const columna = (name) => within(screen.getByRole('region', { name }))

test('aviso sin ver: no se puede preparar ni pedir otro plato hasta pulsar "Aviso visto"', async () => {
  marcarAvisoVisto.mockResolvedValue(visto(ARROZ))
  await abrirCocina(enviado(ARROZ))
  expect(screen.getByText('La ficha indica crustáceos: fumet de gamba.')).toBeVisible()
  expect(boton('Empezar a preparar')).toBeDisabled()
  expect(boton('Pedir otro plato')).not.toBeInTheDocument()

  await userEvent.click(boton('Aviso visto'))
  expect(marcarAvisoVisto).toHaveBeenCalledExactlyOnceWith(ARROZ.codigo)
  expect(await screen.findByText(/^Aviso visto a las/)).toBeVisible()
  expect(boton('Empezar a preparar')).toBeEnabled()
  expect(boton('Pedir otro plato')).toBeEnabled()
})

test('aviso visto: "Empezar a preparar" pasa la comanda a Preparando', async () => {
  cambiarEstado.mockResolvedValue({ ...visto(ARROZ), estado: 'preparando' })
  await abrirCocina(visto(ARROZ))
  await userEvent.click(boton('Empezar a preparar'))
  expect(cambiarEstado).toHaveBeenCalledExactlyOnceWith(ARROZ.codigo, 'preparando')
  expect(await columna('Preparando').findByText('Mesa 4')).toBeVisible()
})

test('aviso visto: "Pedir otro plato" anula la ronda y la quita de cocina', async () => {
  cambiarEstado.mockResolvedValue({ ...visto(ARROZ), estado: 'anulado' })
  await abrirCocina(visto(ARROZ))
  await userEvent.click(boton('Pedir otro plato'))
  expect(cambiarEstado).toHaveBeenCalledExactlyOnceWith(ARROZ.codigo, 'anulado')
  expect(screen.queryByRole('article')).not.toBeInTheDocument()
})

test('sin aviso: se prepara directamente, sin "Pedir otro plato", y se ven las alergias declaradas', async () => {
  await abrirCocina(enviado(POLLO))
  expect(boton('Empezar a preparar')).toBeEnabled()
  expect(boton('Aviso visto')).not.toBeInTheDocument()
  expect(boton('Pedir otro plato')).not.toBeInTheDocument()
  expect(screen.getByText(/^Alergias declaradas: crustáceos, moluscos\. La ficha no las indica en estos platos/)).toBeVisible()
})
