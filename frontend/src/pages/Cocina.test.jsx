import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  cambiarEstado, cambiarEstadoBarra, hayClave, leerBarra, leerCarta, leerCocina, marcarAvisoVisto, marcarAvisoVistoBarra,
} from '../api.js'
import { pitar } from '../components/cocina/pitido.js'
import Tablero from '../components/cocina/Tablero.jsx'
import { ARROZ, CARTA, enviado, POLLO, visto } from '../datosPrueba.js'
import Cocina from './Cocina.jsx'

vi.mock('../api.js')
vi.mock('../components/cocina/pitido.js', async (original) => ({ ...(await original()), pitar: vi.fn(), prepararSonido: vi.fn() }))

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

test('aviso de alergia: lleva el pictograma grande y el nombre de cada alérgeno avisado', async () => {
  await abrirCocina(enviado(ARROZ))
  const lista = screen.getByRole('list', { name: 'Alérgenos del aviso' })
  expect(within(lista).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['crustáceos'])
  expect(lista.querySelector('[title="crustáceos"]')).toHaveClass('size-12')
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

test('cocina no repite la nota cuando solo dice las modificaciones', async () => {
  const base = enviado(POLLO)
  const conNota = (nota, modificaciones) => ({ ...base, lineas: [{ ...base.lineas[0], nota, modificaciones }] })
  await abrirCocina(conNota('sin cebolla', ['sin cebolla']))
  expect(screen.getAllByText('sin cebolla')).toHaveLength(1)
})

test('cocina enseña la nota literal si dice algo más que las modificaciones', async () => {
  const base = enviado(POLLO)
  const conNota = (nota, modificaciones) => ({ ...base, lineas: [{ ...base.lineas[0], nota, modificaciones }] })
  await abrirCocina(conNota('sin cebolla, para compartir', ['sin cebolla']))
  expect(screen.getByText('sin cebolla, para compartir')).toBeVisible()
})

test('cocina indica cuántas líneas de la ronda van a barra', async () => {
  await abrirCocina({ ...enviado(POLLO), otras_lineas: 2 })
  expect(screen.getByText('+ 2 en barra')).toBeVisible()
})

test('cronómetro: minutos desde el envío, ámbar desde 10 y «tarde» desde 20, y avanza solo', async () => {
  vi.useFakeTimers()
  vi.setSystemTime('2026-12-16T12:51:30.000Z') // enviado a las 12:42 → 9 min
  leerCocina.mockResolvedValue({ pedidos: [enviado(POLLO)] })
  await act(async () => render(<Cocina />))
  expect(screen.getByLabelText('9 min esperando')).not.toHaveClass('bg-revisar')

  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(screen.getByLabelText('10 min esperando')).toHaveClass('bg-revisar')

  await act(() => vi.advanceTimersByTimeAsync(10 * 60_000))
  expect(screen.getByLabelText('20 min esperando, va tarde')).toHaveTextContent('20 min · tarde')
  expect(screen.getByRole('article', { name: 'Mesa 4' })).toHaveClass('border-alergia')
})

test('pita al entrar una comanda nueva (no en la primera carga) y el sonido se apaga y se recuerda', async () => {
  vi.useFakeTimers()
  leerCocina.mockResolvedValue({ pedidos: [enviado(POLLO)] })
  await act(async () => render(<Cocina />))
  expect(pitar).not.toHaveBeenCalled()

  leerCocina.mockResolvedValue({ pedidos: [enviado(POLLO), visto(ARROZ)] })
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(pitar).toHaveBeenCalledTimes(1)

  fireEvent.click(screen.getByRole('button', { name: 'Sonido sí' }))
  expect(screen.getByRole('button', { name: 'Sonido no' })).toBeVisible()
  expect(localStorage.getItem('comanda:sonido')).toBe('no')

  leerCocina.mockResolvedValue({ pedidos: [enviado(POLLO), visto(ARROZ), { ...enviado(POLLO), codigo: 'otra-ronda', mesa: 8 }] })
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(screen.getByText('Mesa 8')).toBeVisible()
  expect(pitar).toHaveBeenCalledTimes(1)
})

test('con el sonido apagado antes, la cocina abre en «Sonido no»', async () => {
  localStorage.setItem('comanda:sonido', 'no')
  await abrirCocina(enviado(POLLO))
  expect(screen.getByRole('button', { name: 'Sonido no' })).toBeVisible()
})

// F32 / plan 17.4: la barra ya no es un puesto aparte; es la pestaña Barra del TPV, con la misma comanda.
const CANAS = {
  ...enviado(POLLO),
  codigo: 'ronda-canas',
  mesa: 2,
  estado_barra: 'recibido',
  alergenos_activos: [],
  lineas: [{ ...POLLO.lineas[0], id: 31, plato_id: 19, nombre: 'Caña de cerveza', cantidad: 2, destino: 'barra' }],
}
const abrirBarra = () => render(<Tablero estacion="barra" incrustado />)

test('barra: columnas Pedido y Listo, «Listo» y después «Servido»', async () => {
  leerBarra.mockResolvedValue({ pedidos: [CANAS] })
  cambiarEstadoBarra
    .mockResolvedValueOnce({ ...CANAS, estado_barra: 'listo' })
    .mockResolvedValueOnce({ ...CANAS, estado_barra: 'servido' })
  abrirBarra()
  expect(await screen.findByRole('region', { name: 'Barra' })).toBeVisible()
  expect(await columna('Pedido').findByText('2 × Caña de cerveza')).toBeVisible()
  expect(leerCocina).not.toHaveBeenCalled()

  await userEvent.click(boton('Listo'))
  expect(cambiarEstadoBarra).toHaveBeenLastCalledWith('ronda-canas', 'listo')
  expect(await columna('Listo').findByText('2 × Caña de cerveza')).toBeVisible()

  await userEvent.click(boton('Servido'))
  expect(cambiarEstadoBarra).toHaveBeenLastCalledWith('ronda-canas', 'servido')
  await waitFor(() => expect(screen.queryByRole('article')).not.toBeInTheDocument())
  expect(cambiarEstado).not.toHaveBeenCalled()
})

test('barra: con aviso de alergia hay que marcar «Aviso visto» antes, y no hay «Pedir otro plato»', async () => {
  const conAviso = {
    ...CANAS,
    requiere_aviso: true,
    aviso_visto_en: null,
    alergenos_activos: ['gluten'],
    lineas: [{ ...CANAS.lineas[0], avisos: [{ tipo: 'ingrediente', alergeno: 'gluten', ingredientes: ['cebada'], mensaje: 'La ficha indica gluten: cebada.' }] }],
  }
  leerBarra.mockResolvedValue({ pedidos: [conAviso] })
  marcarAvisoVistoBarra.mockResolvedValue({ ...conAviso, aviso_visto_en: '2026-12-16T12:43:00.000Z' })
  abrirBarra()
  expect(await screen.findByText('La ficha indica gluten: cebada.')).toBeVisible()
  expect(boton('Listo')).toBeDisabled()
  await userEvent.click(boton('Aviso visto'))
  expect(marcarAvisoVistoBarra).toHaveBeenCalledExactlyOnceWith('ronda-canas')
  expect(marcarAvisoVisto).not.toHaveBeenCalled()
  expect(await screen.findByText(/^Aviso visto a las/)).toBeVisible()
  expect(boton('Listo')).toBeEnabled()
  expect(boton('Pedir otro plato')).not.toBeInTheDocument()
})

test('barra vacía: mensaje propio', async () => {
  leerBarra.mockResolvedValue({ pedidos: [] })
  abrirBarra()
  expect(await screen.findByText('Sin pedidos de barra. Los nuevos aparecen aquí solos.')).toBeVisible()
})
