import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { leerCuenta, leerPanel, leerPrevision, preguntarChat } from '../api.js'
import Panel from './Panel.jsx'

vi.mock('../api.js')

// Forma de docs/plan.md 7.3
const POLLO = { numero: 1844, mesa: 4, enviado_en: '2026-12-16T12:43:10.000Z', resumen: 'Pollo asado con limón', margen_centimos: 731 }
const CANAS = { numero: 1843, mesa: 2, enviado_en: '2026-12-16T12:30:00.000Z', resumen: 'Caña de cerveza x2', margen_centimos: 406 }
const HOY = { fecha: '2026-12-16', pedidos: 12, ventas_centimos: 31240, margen_centimos: 20110, ultimas: [POLLO, CANAS] }
const plato = (plato_id, nombre) => ({ plato_id, nombre, unidades: 44, ventas_centimos: 60016, margen_unidad_centimos: 944, margen_total_centimos: 41536 })
const panel = (nombrePlato, hoy = HOY) => ({
  hoy,
  rentabilidad: { desde: '2026-11-19', hasta: '2026-12-16', dia_semana: null, orden: 'margen_total', platos: nombrePlato ? [plato(1, nombrePlato)] : [] },
})
const PREVISION = {
  fecha: '2026-12-17', dia_semana: 4, fechas_usadas: ['2026-12-10', '2026-12-03', '2026-11-26', '2026-11-19'],
  platos: [{ plato_id: 9, nombre: 'Entrecot con patatas', unidades: [9, 10, 11, 9], media: 9.75, preparar: 10 }],
}

// Etapa 5: el panel se abre con la sesión del dueño.
const CUENTA = { email: 'tecnara.grupo04@gmail.com', restaurante: { id: 'lacomanda', nombre: 'La Comanda', mesas: 15, clave_cocina_creada: true, cocina_usuario: 'cocina' } }

beforeEach(() => {
  leerCuenta.mockResolvedValue(CUENTA)
  leerPanel.mockResolvedValue(panel('Entrecot'))
  leerPrevision.mockResolvedValue(PREVISION)
})

const abrir = (ruta = '/panel') => render(
  <MemoryRouter initialEntries={[ruta]}>
    <Routes>
      <Route path="/panel" element={<Panel />} />
      <Route path="/entrar" element={<p>Página para entrar</p>} />
    </Routes>
  </MemoryRouter>,
)
// Sin temporizadores falsos: espera a que llegue la cuenta y se pinte el panel.
const abrirYEsperar = async (ruta) => {
  abrir(ruta)
  await screen.findByRole('heading', { level: 1, name: 'Panel' })
}
const bloque = (name) => within(screen.getByRole('region', { name }))
const hoy = () => screen.getByRole('region', { name: /^Hoy/ })
const rentabilidad = () => bloque('Rentabilidad por plato')
const elegir = (etiqueta, opcion) => userEvent.selectOptions(screen.getByLabelText(etiqueta), opcion)

test('sin sesión lleva a /entrar y no se pide nada del panel', async () => {
  leerCuenta.mockRejectedValue(Object.assign(new Error('caducada'), { status: 401, codigo: 'sesion_no_valida' }))
  abrir()
  expect(await screen.findByText('Página para entrar')).toBeVisible()
  expect(leerPanel).not.toHaveBeenCalled()
})

test('con sesión enseña el restaurante del dueño', async () => {
  await abrirYEsperar()
  expect(screen.getByRole('navigation', { name: 'Menú del dueño' })).toBeVisible()
  expect(screen.getByText('La Comanda')).toBeVisible()
})

test('Hoy enseña la última venta y se actualiza solo a los 3 segundos', async () => {
  vi.useFakeTimers()
  leerPanel.mockResolvedValue(panel('Entrecot', { ...HOY, pedidos: 11, ultimas: [CANAS] }))
  await act(async () => abrir())
  expect(hoy()).toHaveTextContent('Mesa 2 · Caña de cerveza x2 · +4,06 €')
  expect(hoy()).not.toHaveTextContent('Pollo')

  leerPanel.mockResolvedValue(panel('Entrecot'))
  await act(() => vi.advanceTimersByTimeAsync(3000))
  expect(hoy()).toHaveTextContent(/Última venta, a las [\d:]+Mesa 4 · Pollo asado con limón · \+7,31 €/)
  expect(hoy()).toHaveTextContent('Pedidos12')
})

test('si falla una consulta se mantiene lo último y se avisa', async () => {
  vi.useFakeTimers()
  await act(async () => abrir())
  leerPanel.mockRejectedValue(new TypeError('Failed to fetch'))
  await act(() => vi.advanceTimersByTimeAsync(3000))
  expect(hoy()).toHaveTextContent('Pollo asado con limón')
  expect(hoy()).toHaveTextContent('Sin conexión, reintentando')
  expect(rentabilidad().getByText('Entrecot')).toBeVisible()
})

test('cada filtro pide sus datos', async () => {
  await abrirYEsperar()
  await rentabilidad().findByText('Entrecot')
  leerPanel.mockImplementation(async ({ dia_semana } = {}) => panel(dia_semana === 2 ? 'Arroz' : 'Entrecot'))

  await elegir('Día de la semana', 'Los martes')
  expect(leerPanel).toHaveBeenLastCalledWith({ dia_semana: 2, orden: 'margen_total' })
  expect(await rentabilidad().findByText('Arroz')).toBeVisible()

  await elegir('Ordenar por', 'Unidades vendidas')
  expect(leerPanel).toHaveBeenLastCalledWith({ dia_semana: 2, orden: 'unidades' })
  await rentabilidad().findByText('Arroz')

  await elegir('Día de la semana', 'Los domingos')
  expect(leerPanel).toHaveBeenLastCalledWith({ dia_semana: 0, orden: 'unidades' })
})

test('los filtros no cambian Hoy, tampoco en sus consultas siguientes', async () => {
  vi.useFakeTimers()
  leerPanel.mockImplementation(async ({ dia_semana = null } = {}) =>
    (dia_semana === null ? panel('Entrecot') : panel('Arroz', { ...HOY, ultimas: [CANAS] })))
  await act(async () => abrir())
  await act(async () => fireEvent.change(screen.getByLabelText('Día de la semana'), { target: { value: '2' } }))
  await act(() => vi.advanceTimersByTimeAsync(6000))
  expect(rentabilidad().getByText('Arroz')).toBeVisible()
  expect(hoy()).toHaveTextContent('Mesa 4 · Pollo asado con limón · +7,31 €')
})

test('la respuesta de un filtro anterior ni se queda ni pisa a la nueva', async () => {
  await abrirYEsperar()
  await rentabilidad().findByText('Entrecot')
  const lunes = Promise.withResolvers()
  const martes = Promise.withResolvers()
  leerPanel.mockImplementation(({ dia_semana } = {}) => ({ 1: lunes.promise, 2: martes.promise })[dia_semana] ?? Promise.resolve(panel('Entrecot')))

  await elegir('Día de la semana', 'Los lunes')
  expect(rentabilidad().queryByText('Entrecot')).not.toBeInTheDocument()
  expect(rentabilidad().getByRole('status', { name: 'Cargando la rentabilidad' })).toBeVisible()

  await elegir('Día de la semana', 'Los martes')
  await act(async () => martes.resolve(panel('Arroz')))
  await act(async () => lunes.resolve(panel('Croquetas')))
  expect(rentabilidad().getByText('Arroz')).toBeVisible()
  expect(rentabilidad().queryByText('Croquetas')).not.toBeInTheDocument()
})

test('sin ventas: mensajes de vacío y vuelta a todos los días', async () => {
  leerPanel.mockResolvedValue(panel(null, { ...HOY, pedidos: 0, ultimas: [] }))
  await abrirYEsperar()
  expect(await screen.findByText('Todavía no hay ventas hoy. Las nuevas aparecen aquí solas.')).toBeVisible()
  await elegir('Día de la semana', 'Los lunes')
  await userEvent.click(await rentabilidad().findByRole('button', { name: 'Ver todos los días' }))
  expect(screen.getByLabelText('Día de la semana')).toHaveValue('')
})

test('la previsión va de hoy a hoy + 6 en hora de Madrid, empieza en mañana y dice de qué fechas sale', async () => {
  vi.useFakeTimers()
  vi.setSystemTime('2026-12-15T23:30:00Z') // en Madrid ya es día 16
  await act(async () => abrir())
  const fecha = screen.getByLabelText('Para qué día')
  expect([...fecha.options].map((o) => o.value)).toEqual(
    ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'])
  expect(leerPrevision).toHaveBeenCalledExactlyOnceWith('2026-12-17')
  const prevision = screen.getByRole('region', { name: /^Previsión/ })
  expect(prevision).toHaveTextContent('Media de los 4 jueves anteriores: 10 de diciembre, 3 de diciembre, 26 de noviembre y 19 de noviembre.')
  expect(within(prevision).getByRole('row', { name: /Entrecot con patatas.*media 9,75 10$/ })).toBeVisible()
})

test.each([['/panel', false], ['/panel?ia=no', true]])('%s manda sin_ia: %s al chatbot', async (ruta, sin_ia) => {
  preguntarChat.mockResolvedValue({ respuesta: 'Ok', consulta: null, platos: [], modo: 'diccionario' })
  await abrirYEsperar(ruta)
  await userEvent.click(screen.getByRole('button', { name: '¿Qué platos se venden más?' }))
  expect(preguntarChat).toHaveBeenCalledExactlyOnceWith({ pregunta: '¿Qué platos se venden más?', sin_ia })
})
