import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { preguntarAsistente } from '../../api.js'
import Asistente from './Asistente.jsx'

vi.mock('../../api.js')

// JSON de docs/plan.md 7.3
const RESPUESTA = {
  tipo: 'alergenos',
  respuesta: 'Arroz meloso de setas. La ficha indica crustáceos: fumet de gamba. La ficha no indica moluscos. Confírmalo con el personal.',
  plato_id: 7,
  alergenos: ['crustaceos', 'moluscos'],
  modo: 'diccionario',
}
const NO_CONSTA = {
  tipo: 'no_consta', respuesta: 'No consta, pregunta en cocina.', plato_id: 14, alergenos: ['cacahuetes', 'frutos_cascara'], modo: 'diccionario',
}
const preguntar = () => screen.getByRole('button', { name: 'Preguntar' })

// Carta de ejemplo: un plato revisado con alérgeno y otro sin revisar. Los ejemplos salen de aquí.
const PLATOS = [
  { id: 7, nombre: 'Arroz meloso de setas', ficha_revisada: true, alergenos: ['crustaceos', 'leche'] },
  { id: 14, nombre: 'Tarta del día', ficha_revisada: false, alergenos: [] },
]
const ALERGENOS = [{ codigo: 'crustaceos', nombre: 'crustáceos' }, { codigo: 'leche', nombre: 'leche' }]
const EJEMPLOS = [
  '¿Lleva crustáceos el plato Arroz meloso de setas?',
  '¿Lleva leche el plato Tarta del día?',
  '¿Qué platos llevan sésamo?',
]

test('los ejemplos se generan con los platos reales de la carta', () => {
  render(<Asistente platos={PLATOS} alergenos={ALERGENOS} />)
  expect(screen.getAllByRole('button').map((b) => b.textContent.trim())).toEqual(['Preguntar', ...EJEMPLOS])
})

test.each([
  [EJEMPLOS[0], 7, RESPUESTA],
  [EJEMPLOS[1], 14, NO_CONSTA],
  [EJEMPLOS[2], null, RESPUESTA],
])('el ejemplo "%s" pregunta al pulsarlo (con su plato) y pinta la respuesta', async (ejemplo, plato_id, respuesta) => {
  preguntarAsistente.mockResolvedValue(respuesta)
  render(<Asistente platos={PLATOS} alergenos={ALERGENOS} />)
  await userEvent.click(screen.getByRole('button', { name: ejemplo }))
  expect(preguntarAsistente).toHaveBeenCalledExactlyOnceWith({ pregunta: ejemplo, plato_id, sin_ia: false, idioma: 'es' })
  expect(await screen.findByText(respuesta.respuesta)).toBeVisible()
})

test.each([
  ['Con IA', 'ia', false],
  ['Sin IA', 'diccionario', true],
])('muestra "%s" según el modo de la respuesta y manda sin_ia', async (etiqueta, modo, sinIA) => {
  preguntarAsistente.mockResolvedValue({ ...RESPUESTA, modo })
  render(<Asistente sinIA={sinIA} />)
  await userEvent.type(screen.getByLabelText('Tu pregunta'), ' ¿Lleva leche? {Enter}')
  expect(preguntarAsistente).toHaveBeenCalledExactlyOnceWith({ pregunta: '¿Lleva leche?', plato_id: null, sin_ia: sinIA, idioma: 'es' })
  expect(await screen.findByText(etiqueta)).toBeVisible()
})

test('los botones se desactivan mientras espera', async () => {
  const { promise, resolve } = Promise.withResolvers()
  preguntarAsistente.mockReturnValue(promise)
  render(<Asistente />)
  await userEvent.type(screen.getByLabelText('Tu pregunta'), '¿Lleva leche?')
  await userEvent.click(preguntar())
  for (const boton of screen.getAllByRole('button')) expect(boton).toBeDisabled()

  resolve(RESPUESTA)
  await screen.findByText(RESPUESTA.respuesta)
  expect(preguntar()).toBeEnabled()
})

test.each([
  ['de la API: su texto', Object.assign(new Error('La pregunta no es válida.'), { status: 400, codigo: 'datos_no_validos' }), 'La pregunta no es válida.'],
  ['de red: un texto propio', new TypeError('Failed to fetch'), 'No se ha podido consultar. Inténtalo de nuevo.'],
])('error %s, y se puede volver a preguntar', async (_, error, texto) => {
  preguntarAsistente.mockRejectedValue(error)
  render(<Asistente />)
  await userEvent.type(screen.getByLabelText('Tu pregunta'), '¿Lleva leche?{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent(texto)
  expect(preguntar()).toBeEnabled()
})

test('una pregunta en inglés responde en inglés aunque la interfaz esté en español', async () => {
  const PLATO = {
    id: 7, nombre: 'Arroz meloso de setas', ficha_revisada: true, alergenos: ['crustaceos'],
    ingredientes: [{ nombre: 'fumet de gamba', alergenos: ['crustaceos'] }], trazas: [],
  }
  preguntarAsistente.mockResolvedValue({
    tipo: 'alergenos', respuesta: 'Arroz meloso de setas. La ficha indica crustáceos: fumet de gamba. Confírmalo con el personal.',
    plato_id: 7, alergenos: ['crustaceos'], modo: 'ia',
  })
  render(<Asistente platos={[PLATO]} alergenos={[{ codigo: 'crustaceos', nombre: 'crustáceos' }]} />)
  await userEvent.type(screen.getByLabelText('Tu pregunta'), 'Does the arroz meloso de setas contain crustaceans?{Enter}')
  expect(await screen.findByText('Creamy mushroom rice. The recipe card lists crustaceans: prawn stock. Check with the staff.')).toBeVisible()
})

test('las listas sin alérgeno también salen en inglés cuando la pregunta es en inglés', async () => {
  const PLATOS = [
    { id: 1, nombre: 'Croquetas de jamón', ficha_revisada: true, alergenos: ['leche'], ingredientes: [{ nombre: 'leche', alergenos: ['leche'] }], trazas: [] },
    { id: 2, nombre: 'Ensaladilla rusa', ficha_revisada: true, alergenos: [], ingredientes: [{ nombre: 'patata', alergenos: [] }], trazas: [] },
    { id: 14, nombre: 'Tarta del día', ficha_revisada: false, alergenos: [], ingredientes: [], trazas: [] },
  ]
  preguntarAsistente.mockResolvedValue({
    tipo: 'lista_sin', respuesta: 'La ficha no indica leche en: Ensaladilla rusa. No consta: Tarta del día. Confírmalo con el personal.',
    plato_id: null, alergenos: ['leche'], modo: 'ia',
  })
  render(<Asistente platos={PLATOS} alergenos={[{ codigo: 'leche', nombre: 'leche' }]} />)
  await userEvent.type(screen.getByLabelText('Tu pregunta'), 'Im Alergic to milk{Enter}')
  expect(await screen.findByText('The recipe card does not list milk in: Russian salad. Not on record: Cake of the day. Check with the staff.')).toBeVisible()
})

test('la pregunta no pasa de 300 caracteres', () => {
  render(<Asistente />)
  expect(screen.getByLabelText('Tu pregunta')).toHaveAttribute('maxlength', '300')
})
