import { expect, test } from 'vitest'
import { CONTENIDO_EN } from './contenidoEn.js'
import { esPreguntaEnIngles, TEXTOS } from './idioma.js'

// Regla N13 en los dos idiomas: nunca «apto», «seguro», «sin alérgenos»; en inglés, tampoco «safe».
const PROHIBIDO = /(?<!\p{L})(?:segur[oa]s?|apt[oa]s?|sin\s+alérgenos|safe(?:ly|ty)?|allergen[- ]free)(?!\p{L})/iu

// Todos los textos de un diccionario, llamando a las funciones con un valor de ejemplo.
const textosDe = (valor) =>
  typeof valor === 'function' ? [String(valor('X'))]
    : typeof valor === 'object' ? Object.values(valor).flatMap(textosDe)
      : [String(valor)]

test.each(Object.keys(TEXTOS))('los textos en «%s» cumplen la regla N13', (idioma) => {
  expect(textosDe(TEXTOS[idioma]).filter((texto) => PROHIBIDO.test(texto))).toEqual([])
})

test('los dos idiomas tienen las mismas claves', () => {
  expect(Object.keys(TEXTOS.en).sort()).toEqual(Object.keys(TEXTOS.es).sort())
  expect(Object.keys(TEXTOS.en.etapas)).toEqual(Object.keys(TEXTOS.es.etapas))
})

test('en inglés, la ficha que no indica tus alérgenos no se traduce como «safe»', () => {
  expect(TEXTOS.en.noIndicaTus).toBe('Not listed in the recipe card')
  expect(TEXTOS.es.noIndicaTus).toBe('La ficha no indica tus alérgenos')
})

test('detecta si la pregunta está en inglés', () => {
  expect(esPreguntaEnIngles('What is the cheapest dish?')).toBe(true)
  expect(esPreguntaEnIngles('Are there vegan options?')).toBe(true)
  expect(esPreguntaEnIngles('Does the cheesecake contain gluten?')).toBe(true)
  expect(esPreguntaEnIngles('¿Cuál es el plato más barato?')).toBe(false)
  expect(esPreguntaEnIngles('¿Qué platos veganos tenéis?')).toBe(false)
  expect(esPreguntaEnIngles('¿Lleva leche la tarta de queso?')).toBe(false)
})

test('el contenido de la carta en inglés no usa palabras prohibidas y no tiene traducciones vacías', () => {
  const malos = Object.entries(CONTENIDO_EN).filter(([, texto]) => typeof texto !== 'string' || !texto.trim() || PROHIBIDO.test(texto))
  expect(malos).toEqual([])
})
