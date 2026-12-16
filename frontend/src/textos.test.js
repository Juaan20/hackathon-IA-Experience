import { expect, test } from 'vitest'

// Regla N13 del plan: la app nunca afirma que un plato no tiene riesgo.
const PROHIBIDO = /(?<!\p{L})(?:segur[oa]s?|apt[oa]s?|sin\s+alérgenos)(?!\p{L})/giu
const COMENTARIOS = /\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g

const archivos = import.meta.glob(['./**/*.{js,jsx}', '!./**/*.test.*'], { query: '?raw', import: 'default', eager: true })

test('ningún texto de src promete que un plato no tiene riesgo', () => {
  expect(Object.keys(archivos)).toContain('./components/mesa/Asistente.jsx')
  const encontrados = Object.entries(archivos).flatMap(([archivo, codigo]) =>
    (codigo.replace(COMENTARIOS, '').match(PROHIBIDO) ?? []).map((palabra) => `${archivo}: ${palabra}`))
  expect(encontrados).toEqual([])
})
