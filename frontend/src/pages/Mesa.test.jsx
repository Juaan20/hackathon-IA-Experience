import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { confirmarPedido, corregirPedido, crearPedido, leerCarta, leerPedido, preguntarAsistente } from '../api.js'
import { ARROZ, CARTA, enviado, NOTA, POLLO, visto } from '../datosPrueba.js'
import Mesa from './Mesa.jsx'

vi.mock('../api.js')

let usuario
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] })
  usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  leerCarta.mockResolvedValue(CARTA)
  crearPedido.mockResolvedValue(ARROZ)
  confirmarPedido.mockResolvedValue(enviado(ARROZ))
  leerPedido.mockResolvedValue(enviado(ARROZ))
})

const abrirMesa = (ruta = '/mesa/4') =>
  render(<MemoryRouter initialEntries={[ruta]}><Routes><Route path="/mesa/:n" element={<Mesa />} /></Routes></MemoryRouter>)
const pulsar = async (name) => usuario.click(await screen.findByRole('button', { name }))
const pasan = (ms) => act(() => vi.advanceTimersByTimeAsync(ms))

async function revisarPlato(plato, nota) {
  await pulsar(plato)
  if (nota) await usuario.type(screen.getByLabelText('Nota para cocina'), nota)
  await pulsar('Añadir')
  await pulsar('Revisar pedido')
  await screen.findByText('Total')
}

test('la revisión pinta el cambio, las alergias y el aviso, y envía aceptándolo', async () => {
  abrirMesa()
  await revisarPlato(/Arroz meloso/, NOTA)

  expect(crearPedido).toHaveBeenCalledExactlyOnceWith({
    mesa: 4, alergenos_marcados: [], sin_ia: false, lineas: [{ plato_id: 7, cantidad: 1, nota: NOTA }],
  })
  expect(screen.getByText('sin cebolla')).toBeVisible()
  expect(screen.getByText('crustáceos')).toBeVisible()
  expect(screen.getByText('moluscos')).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('La ficha indica crustáceos: fumet de gamba.')

  await pulsar('Enviar con aviso a cocina')
  expect(confirmarPedido).toHaveBeenCalledExactlyOnceWith(ARROZ.codigo, true)
})

test('lo recordado viaja en la ronda siguiente, que sin aviso se envía con false', async () => {
  abrirMesa()
  await revisarPlato(/Arroz meloso/, NOTA)
  await pulsar('Recordar para las próximas rondas')
  expect(screen.getByText('Recordadas en este móvil: crustáceos, moluscos')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Mis alergias: 2' })).toBeVisible()
  await pulsar('Enviar con aviso a cocina')

  crearPedido.mockResolvedValue(POLLO)
  confirmarPedido.mockResolvedValue(enviado(POLLO))
  await pulsar('Pedir otra ronda')
  await revisarPlato(/Pollo asado/)
  expect(crearPedido).toHaveBeenLastCalledWith({
    mesa: 4, alergenos_marcados: ['crustaceos', 'moluscos'], sin_ia: false, lineas: [{ plato_id: 12, cantidad: 1, nota: '' }],
  })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  await pulsar('Enviar pedido')
  expect(confirmarPedido).toHaveBeenLastCalledWith(POLLO.codigo, false)
})

test('el móvil muestra que cocina ha visto el aviso y, si anula, vuelve a la carta y deja de consultar', async () => {
  abrirMesa()
  await revisarPlato(/Arroz meloso/, NOTA)
  await pulsar('Enviar con aviso a cocina')
  expect(await screen.findByText('Recibido')).toBeVisible()

  leerPedido.mockResolvedValue(visto(ARROZ))
  await pasan(2500)
  expect(screen.getByText('Cocina ha visto tu aviso de crustáceos')).toBeVisible()

  leerPedido.mockResolvedValue({ ...visto(ARROZ), estado: 'anulado' })
  await pasan(2500)
  expect(screen.getByText('Cocina te pide que elijas otro plato. Esta ronda no se preparará.')).toBeVisible()
  expect(screen.queryByText(/Cocina ha visto tu aviso/)).not.toBeInTheDocument()

  const consultas = leerPedido.mock.calls.length
  await pasan(10_000)
  expect(leerPedido).toHaveBeenCalledTimes(consultas)

  expect(screen.queryByRole('heading', { name: 'Principales' })).not.toBeInTheDocument()
  await pulsar('Volver a la carta')
  expect(screen.getByRole('heading', { name: 'Principales' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Revisar pedido' })).not.toBeInTheDocument()
})

test('"No es una alergia" manda la lista completa y la nota deja de estar rodeada', async () => {
  const corregido = (...codigos) => ({
    ...ARROZ,
    requiere_aviso: !codigos.includes('crustaceos'),
    alergenos_activos: ARROZ.alergenos_activos.filter((c) => !codigos.includes(c)),
    lineas: ARROZ.lineas.map((l) => ({
      ...l,
      revisar: true,
      avisos: codigos.includes('crustaceos') ? [] : l.avisos,
      detecciones: l.detecciones.map((d) => ({ ...d, corregida: codigos.includes(d.alergeno) })),
    })),
  })
  const { container } = abrirMesa()
  await revisarPlato(/Arroz meloso/, NOTA)
  expect(container.querySelector('.rodeado')).toHaveTextContent('marisco')

  corregirPedido.mockResolvedValue(corregido('moluscos'))
  await pulsar('No es una alergia: moluscos')
  expect(corregirPedido).toHaveBeenLastCalledWith(ARROZ.codigo, [{ linea_id: 9012, alergeno: 'moluscos' }])

  corregirPedido.mockResolvedValue(corregido('crustaceos', 'moluscos'))
  await pulsar('No es una alergia: crustáceos')
  expect(corregirPedido).toHaveBeenLastCalledWith(ARROZ.codigo, [
    { linea_id: 9012, alergeno: 'crustaceos' },
    { linea_id: 9012, alergeno: 'moluscos' },
  ])
  expect(await screen.findByText('El cliente dice que no es alergia: crustáceos, moluscos')).toBeVisible()
  expect(container.querySelector('.rodeado')).toBeNull()
  expect(screen.getByText(NOTA)).toBeVisible()
})

test('con ?ia=no se ve "Modo sin IA" y el pedido y el asistente piden sin_ia', async () => {
  preguntarAsistente.mockResolvedValue({ tipo: 'no_consta', respuesta: 'No consta, pregunta en cocina.', plato_id: 14, alergenos: [], modo: 'diccionario' })
  abrirMesa('/mesa/5?ia=no')
  expect(screen.getByText('Modo sin IA')).toBeVisible()

  const asistente = within(screen.getByRole('region', { name: 'Pregunta por un alérgeno' }))
  await usuario.click(asistente.getByRole('button', { name: /tarta del día/ }))
  await waitFor(() => expect(preguntarAsistente).toHaveBeenCalledWith(expect.objectContaining({ sin_ia: true })))

  await revisarPlato(/Arroz meloso de setas.*15,00/)
  expect(crearPedido).toHaveBeenCalledWith(expect.objectContaining({ mesa: 5, sin_ia: true }))
})
