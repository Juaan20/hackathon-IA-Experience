import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { preguntarChat } from '../../api.js'
import Chatbot from './Chatbot.jsx'

vi.mock('../../api.js')

// JSON de docs/plan.md 7.3
const RESPUESTA = {
  respuesta: 'Los martes de los últimos 28 días, el plato con más margen total es Arroz meloso de setas: 415,36 € con 44 unidades.',
  consulta: { dia_semana: 2, orden: 'margen_total' },
  platos: [
    { plato_id: 7, nombre: 'Arroz meloso de setas', unidades: 44, ventas_centimos: 60016, margen_unidad_centimos: 944, margen_total_centimos: 41536 },
  ],
  modo: 'diccionario',
}
const campo = () => screen.getByLabelText('Tu pregunta')
const preguntar = () => screen.getByRole('button', { name: 'Preguntar' })

test.each(['¿Qué producto me sale más rentable el martes?', '¿Qué platos se venden más?', '¿Qué deja más margen por unidad?'])(
  'el ejemplo "%s" pregunta al pulsarlo y pinta solo la respuesta', async (ejemplo) => {
    preguntarChat.mockResolvedValue(RESPUESTA)
    const { container } = render(<Chatbot />)
    await userEvent.click(screen.getByRole('button', { name: ejemplo }))
    expect(preguntarChat).toHaveBeenCalledExactlyOnceWith({ pregunta: ejemplo, sin_ia: false })
    expect(await screen.findByText(RESPUESTA.respuesta)).toBeVisible()
    expect(container).not.toHaveTextContent('margen_total')
  })

test.each([
  ['Con IA', 'ia', false],
  ['Sin IA', 'diccionario', true],
])('muestra "%s" según el modo de la respuesta y manda sin_ia', async (etiqueta, modo, sinIA) => {
  preguntarChat.mockResolvedValue({ ...RESPUESTA, modo })
  render(<Chatbot sinIA={sinIA} />)
  await userEvent.type(campo(), ' ¿Qué vendo más? {Enter}')
  expect(preguntarChat).toHaveBeenCalledExactlyOnceWith({ pregunta: '¿Qué vendo más?', sin_ia: sinIA })
  expect(await screen.findByText(etiqueta)).toBeVisible()
})

test('pinta el HTML de la respuesta como texto', async () => {
  const respuesta = '<img src=x onerror=alert(1)> Arroz'
  preguntarChat.mockResolvedValue({ ...RESPUESTA, respuesta })
  const { container } = render(<Chatbot />)
  await userEvent.type(campo(), '¿Qué vendo más?{Enter}')
  expect(await screen.findByText(respuesta)).toBeVisible()
  expect(container.querySelector('img')).toBeNull()
})

test('los botones se desactivan mientras espera', async () => {
  const { promise, resolve } = Promise.withResolvers()
  preguntarChat.mockReturnValue(promise)
  render(<Chatbot />)
  await userEvent.type(campo(), '¿Qué vendo más?')
  await userEvent.click(preguntar())
  for (const boton of screen.getAllByRole('button')) expect(boton).toBeDisabled()

  resolve(RESPUESTA)
  await screen.findByText(RESPUESTA.respuesta)
  expect(preguntar()).toBeEnabled()
})

test.each([
  ['de la API: su texto', Object.assign(new Error('Revisa los datos e inténtalo de nuevo.'), { status: 400, codigo: 'datos_no_validos' }), 'Revisa los datos e inténtalo de nuevo.'],
  ['de red: un texto propio', new TypeError('Failed to fetch'), 'No se ha podido consultar. Inténtalo de nuevo.'],
])('error %s, y se puede volver a preguntar', async (_, error, texto) => {
  preguntarChat.mockRejectedValue(error)
  render(<Chatbot />)
  await userEvent.type(campo(), '¿Qué vendo más?{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent(texto)
  expect(preguntar()).toBeEnabled()
})

test('pinta «Cómo se ha calculado» con los filtros y los datos que devuelve la API', async () => {
  preguntarChat.mockResolvedValue({
    ...RESPUESTA,
    contexto: ['Últimos 28 días (19/11–16/12)', 'Martes', 'Margen total'],
    detalle: [
      { nombre: 'Arroz meloso de setas', valor: '415,36 € · 44 unidades' },
      { nombre: 'Entrecot con patatas', valor: '287,99 € · 31 unidades' },
    ],
  })
  render(<Chatbot />)
  await userEvent.type(campo(), '¿Qué me conviene?{Enter}')
  const filtros = await screen.findByRole('list', { name: 'Filtros de la consulta' })
  expect(within(filtros).getAllByRole('listitem').map((li) => li.textContent))
    .toEqual(['Últimos 28 días (19/11–16/12)', 'Martes', 'Margen total'])
  const datos = screen.getByRole('list', { name: 'Datos de la consulta' })
  expect(within(datos).getAllByRole('listitem').map((li) => li.textContent))
    .toEqual(['Arroz meloso de setas415,36 € · 44 unidades', 'Entrecot con patatas287,99 € · 31 unidades'])
  expect(screen.getByText('Cómo se ha calculado')).toBeVisible()
})

test('sin contexto ni detalle (respuesta antigua o ayuda) no pinta el bloque de cálculo', async () => {
  preguntarChat.mockResolvedValue(RESPUESTA)
  render(<Chatbot />)
  await userEvent.type(campo(), '¿Qué me conviene?{Enter}')
  await screen.findByText(RESPUESTA.respuesta)
  expect(screen.queryByText('Cómo se ha calculado')).not.toBeInTheDocument()
})

test('la pregunta no pasa de 300 caracteres', () => {
  render(<Chatbot />)
  expect(campo()).toHaveAttribute('maxlength', '300')
})
