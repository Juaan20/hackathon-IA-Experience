import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  confirmarPedido, corregirPedido, crearPedido, fijarSesionMesa, leerCarta, leerPedido, leerPedidoMesa, llamar, preguntarAsistente, unirseMesa,
} from '../api.js'
import { ARROZ, CARTA as CARTA_BASE, enviado, NOTA, POLLO, visto } from '../datosPrueba.js'
import { hora } from '../formato.js'
import Mesa from './Mesa.jsx'

vi.mock('../api.js')

// Carta de la etapa 6 (plan 13.3): marca, menú del día y la tarta agotada.
const CARTA = {
  ...CARTA_BASE,
  marca: { color: 'granate', lema: 'Cocina de mercado y tapas' },
  menu_dia: { precio_centimos: 1350, descripcion: 'Pan, bebida y postre o café', primeros: [7], segundos: [12], postres: [14] },
  categorias: CARTA_BASE.categorias.map((c) => ({ ...c, destino: 'cocina' })),
  platos: CARTA_BASE.platos.map((p) => ({ ...p, agotado: p.id === 14 })),
}
// Regla N13, igual que textos.test.js, más «safe» en inglés.
const PROHIBIDO = /(?<!\p{L})(?:segur[oa]s?|apt[oa]s?|sin\s+alérgenos|safe)(?!\p{L})/iu

// Etapa 10: token fijo del QR (etapa 8) y token de sesión que da «unirse» con la mesa abierta.
const TOKEN = 'AbCdEfGhIjKlMnOpQrStUv'
const SESION = 'sesion-del-movil-de-la-mesa'
const errorApi = (status, codigo, mensaje) => Object.assign(new Error(mensaje), { status, codigo })

let usuario
beforeEach(() => {
  localStorage.setItem('comanda:token:4', TOKEN)
  localStorage.setItem('comanda:token:5', TOKEN)
  unirseMesa.mockResolvedValue({ sesion: SESION, abierta_en: '2026-12-16T13:00:00.000Z' })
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
  await revisarPlato(/^Arroz meloso/, NOTA)

  expect(crearPedido).toHaveBeenCalledExactlyOnceWith({
    mesa: 4, alergenos_marcados: [], sin_ia: false, lineas: [{ plato_id: 7, cantidad: 1, nota: NOTA }], menus: [],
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
  await revisarPlato(/^Arroz meloso/, NOTA)
  await pulsar('Recordar para las próximas rondas')
  expect(screen.getByText('Recordadas en este móvil: crustáceos, moluscos')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Mis alergias: 2' })).toBeVisible()
  await pulsar('Enviar con aviso a cocina')

  crearPedido.mockResolvedValue(POLLO)
  confirmarPedido.mockResolvedValue(enviado(POLLO))
  await pulsar('Pedir otra ronda')
  await revisarPlato(/^Pollo asado/)
  expect(crearPedido).toHaveBeenLastCalledWith({
    mesa: 4, alergenos_marcados: ['crustaceos', 'moluscos'], sin_ia: false, lineas: [{ plato_id: 12, cantidad: 1, nota: '' }], menus: [],
  })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  await pulsar('Enviar pedido')
  expect(confirmarPedido).toHaveBeenLastCalledWith(POLLO.codigo, false)
})

test('el móvil muestra que cocina ha visto el aviso y, si anula, vuelve a la carta y deja de consultar', async () => {
  abrirMesa()
  await revisarPlato(/^Arroz meloso/, NOTA)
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
  await revisarPlato(/^Arroz meloso/, NOTA)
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
  await usuario.click(await asistente.findByRole('button', { name: /Tarta del día/ }))
  await waitFor(() => expect(preguntarAsistente).toHaveBeenCalledWith(expect.objectContaining({ sin_ia: true })))

  await revisarPlato(/^Arroz meloso de setas.*15,00/)
  expect(crearPedido).toHaveBeenCalledWith(expect.objectContaining({ mesa: 5, sin_ia: true }))
})

test('la cabecera usa el logo del restaurante en lugar de la inicial si existe', async () => {
  leerCarta.mockResolvedValue({ ...CARTA, marca: { ...CARTA.marca, logo: '/api/r/lacomanda/logo?v=1' } })
  const { container } = abrirMesa()
  await screen.findByText('Cocina de mercado y tapas')
  expect(container.querySelector('header img[src="/api/r/lacomanda/logo?v=1"]')).not.toBeNull()
})

test('la dieta se elige entre Mis alergias y La mesa, se guarda y se puede quitar', async () => {
  const { unmount } = abrirMesa()
  const cabecera = await screen.findByRole('banner')
  const botones = within(cabecera).getAllByRole('button').map((b) => b.textContent.trim())
  expect(botones.slice(3, 6)).toEqual(['Mis alergias: 0', 'Dieta', 'La mesa'])

  await usuario.click(within(cabecera).getByRole('button', { name: 'Dieta' }))
  const hoja = within(screen.getByRole('dialog', { name: 'Mi dieta' }))
  expect(hoja.getByText('Elige si eres vegano o vegetariano. Se guarda en este móvil.')).toBeVisible()
  await usuario.click(hoja.getByRole('radio', { name: 'Vegano' }))
  expect(JSON.parse(localStorage.getItem('comanda:mesa:4')).dieta).toBe('vegano')
  await usuario.click(hoja.getByRole('button', { name: 'Hecho' }))
  expect(within(cabecera).getByRole('button', { name: 'Dieta: Vegano' })).toBeVisible()

  unmount()
  abrirMesa()
  expect(await screen.findByRole('button', { name: 'Dieta: Vegano' })).toBeVisible()
  await usuario.click(screen.getByRole('button', { name: 'Dieta: Vegano' }))
  await usuario.click(within(screen.getByRole('dialog')).getByRole('radio', { name: 'Ninguna' }))
  await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hecho' }))
  expect(screen.getByRole('button', { name: 'Dieta' })).toBeVisible()
})

test('la ficha muestra el sello Vegano o Vegetariano solo si está marcado y se traduce en inglés', async () => {
  leerCarta.mockResolvedValue({
    ...CARTA,
    platos: CARTA.platos.map((p) => (p.id === 7 ? { ...p, vegano: true, vegetariano: true }
      : p.id === 12 ? { ...p, vegano: false, vegetariano: true } : p)),
  })
  abrirMesa()
  expect(within(await screen.findByRole('button', { name: /^Arroz meloso/ })).getByRole('img', { name: 'Vegano' })).toBeVisible()
  expect(within(screen.getByRole('button', { name: /^Pollo asado/ })).getByRole('img', { name: 'Vegetariano' })).toBeVisible()
  await pulsar(/^Arroz meloso/)
  expect(within(screen.getByRole('dialog')).getByText('Vegano')).toBeVisible()
  await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' }))

  await pulsar(/^Pollo asado/)
  expect(within(screen.getByRole('dialog')).getByText('Vegetariano')).toBeVisible()
  await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' }))

  await pulsar('EN')
  expect(within(screen.getByRole('button', { name: /^Creamy mushroom rice/ })).getByRole('img', { name: 'Vegan' })).toBeVisible()
  await pulsar(/^Creamy mushroom rice/)
  expect(within(screen.getByRole('dialog')).getByText('Vegan')).toBeVisible()
})

test('la dieta elegida se ve en la carta: aviso, platos que coinciden resaltados y el resto atenuados', async () => {
  leerCarta.mockResolvedValue({
    ...CARTA,
    platos: CARTA.platos.map((p) => (p.id === 7 ? { ...p, vegano: true, vegetariano: true }
      : p.id === 12 ? { ...p, vegano: false, vegetariano: true } : p)),
  })
  abrirMesa()
  await pulsar('Dieta')
  await usuario.click(within(screen.getByRole('dialog', { name: 'Mi dieta' })).getByRole('radio', { name: 'Vegano' }))
  await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hecho' }))

  const aviso = screen.getByRole('region', { name: 'Tu dieta: Vegano' })
  expect(aviso).toHaveTextContent('1 de 3 platos marcados como Vegano')
  expect(aviso).toHaveTextContent(/los demás se atenúan/)

  const arroz = screen.getByRole('button', { name: /^Arroz meloso/ })
  expect(arroz).toHaveTextContent('Marcado como Vegano')
  expect(arroz).not.toHaveClass('opacity-60')
  const pollo = screen.getByRole('button', { name: /^Pollo asado/ })
  expect(pollo).toHaveTextContent('No marcado como Vegano')
  expect(pollo).toHaveClass('opacity-60')
  const tarta = screen.getByRole('button', { name: /^Tarta del día/ })
  expect(tarta).toHaveTextContent('No marcado como Vegano')
})

test('avisa si se marcan Vegano y alergia a la leche o los huevos, sin bloquear', async () => {
  abrirMesa()
  await pulsar('Mis alergias: 0')
  const alergias = within(screen.getByRole('dialog', { name: 'Mis alergias' }))
  await usuario.click(alergias.getByRole('checkbox', { name: /leche/i }))
  await usuario.click(alergias.getByRole('button', { name: 'Hecho' }))

  await pulsar('Dieta')
  const hojaDieta = within(screen.getByRole('dialog', { name: 'Mi dieta' }))
  await usuario.click(hojaDieta.getByRole('radio', { name: 'Vegano' }))
  expect(hojaDieta.getByText(/Has marcado Vegano y alergia a leche/)).toBeVisible()
  // No bloquea: se puede guardar igualmente.
  await usuario.click(hojaDieta.getByRole('button', { name: 'Hecho' }))
  expect(screen.getByRole('button', { name: 'Dieta: Vegano' })).toBeVisible()

  await pulsar('Mis alergias: 1')
  const hojaAlergias = within(screen.getByRole('dialog', { name: 'Mis alergias' }))
  expect(hojaAlergias.getByText(/Has marcado Vegano y alergia a leche/)).toBeVisible()
})

test('en inglés, los ejemplos y la respuesta del asistente salen en inglés', async () => {
  localStorage.setItem('comanda:idioma', 'en')
  preguntarAsistente.mockResolvedValue({
    tipo: 'alergenos', respuesta: 'Arroz meloso de setas. La ficha indica crustáceos: fumet de gamba. Confírmalo con el personal.',
    plato_id: 7, alergenos: ['crustaceos'], modo: 'diccionario',
  })
  abrirMesa()
  const asistente = within(await screen.findByRole('region', { name: 'Ask about an allergen' }))
  expect(asistente.getByRole('button', { name: 'Does the dish Creamy mushroom rice contain crustaceans?' })).toBeVisible()
  expect(asistente.getByRole('button', { name: 'Does the dish Cake of the day contain milk?' })).toBeVisible()
  expect(asistente.getByRole('button', { name: 'Which dishes contain sesame?' })).toBeVisible()
  await usuario.click(asistente.getByRole('button', { name: 'Does the dish Creamy mushroom rice contain crustaceans?' }))
  expect(preguntarAsistente).toHaveBeenCalledExactlyOnceWith({
    pregunta: 'Does the dish Creamy mushroom rice contain crustaceans?', plato_id: 7, sin_ia: false, idioma: 'en',
  })
  expect(await asistente.findByText('Creamy mushroom rice. The recipe card lists crustaceans: prawn stock. Check with the staff.')).toBeVisible()
  expect(asistente.getByText('Without AI')).toBeVisible()
})

test('el avatar del asistente pasa de reposo a pensando y luego a responde', async () => {
  const pendiente = Promise.withResolvers()
  preguntarAsistente.mockReturnValue(pendiente.promise)
  const { container } = abrirMesa()
  const avatar = () => container.querySelector('.avatar-cocinero')
  expect(avatar()).toHaveAttribute('data-estado', 'reposo')

  const asistente = within(await screen.findByRole('region', { name: 'Pregunta por un alérgeno' }))
  await usuario.click(asistente.getByRole('button', { name: /Tarta del día/ }))
  expect(avatar()).toHaveAttribute('data-estado', 'pensando')

  await act(async () => pendiente.resolve({
    tipo: 'no_consta', respuesta: 'No consta, pregunta en cocina.', plato_id: 14, alergenos: [], modo: 'diccionario',
  }))
  expect(avatar()).toHaveAttribute('data-estado', 'responde')
  expect(asistente.getByText('No consta, pregunta en cocina.')).toBeVisible()
})

test('F26: la primera vez pregunta por las alergias; «No, ninguna» se recuerda en este móvil', async () => {
  const { unmount } = abrirMesa()
  expect(await screen.findByRole('heading', { name: '¿Alguien de la mesa tiene alguna alergia?' })).toBeVisible()
  // Sin alergias marcadas, cada plato solo enseña sus pictogramas.
  expect(screen.getByRole('button', { name: /^Arroz meloso/ })).not.toHaveTextContent(/Contiene|La ficha no indica tus alérgenos/)
  expect(within(screen.getByRole('button', { name: /^Arroz meloso/ })).getByRole('img', { name: 'crustáceos' })).toBeVisible()

  await pulsar('No, ninguna')
  expect(screen.queryByRole('heading', { name: /tiene alguna alergia/ })).not.toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('comanda:mesa:4')).preguntado).toBe(true)

  unmount()
  abrirMesa()
  await screen.findByRole('heading', { name: 'Principales' })
  expect(screen.queryByRole('heading', { name: /tiene alguna alergia/ })).not.toBeInTheDocument()
})

test('F26: con alergias marcadas sale la cinta y cada plato dice lo que indica su ficha, sin prometer nada (N13)', async () => {
  abrirMesa()
  await pulsar('Sí, marcarlas')
  await usuario.click(screen.getByRole('checkbox', { name: 'crustáceos' }))
  await pulsar('Hecho')

  expect(screen.getByText(/Mesa con alergia a:/)).toHaveTextContent('Mesa con alergia a: crustáceos')
  expect(screen.queryByRole('heading', { name: /tiene alguna alergia/ })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Arroz meloso/ })).toHaveTextContent('Contiene crustáceos')
  expect(screen.getByRole('button', { name: /^Pollo asado/ })).toHaveTextContent('La ficha no indica tus alérgenos')
  expect(screen.getByRole('button', { name: /^Tarta del día/ })).toHaveTextContent('No consta, pregunta en cocina')
  expect(JSON.parse(localStorage.getItem('comanda:mesa:4'))).toMatchObject({ alergenos: ['crustaceos'], preguntado: true })
  expect(document.body.textContent).not.toMatch(PROHIBIDO)

  // La ficha del plato tampoco usa jerga ni promete nada.
  await pulsar(/^Pollo asado/)
  const ficha = screen.getByRole('dialog')
  expect(ficha).toHaveTextContent('La ficha no indica tus alérgenos')
  expect(ficha).not.toHaveTextContent(/Ficha revisada|La ficha no indica ninguna/)
  expect(ficha.textContent).not.toMatch(PROHIBIDO)
})

test('F29: un plato agotado sale tachado y no se puede añadir; el 409 del servidor se enseña', async () => {
  abrirMesa()
  const tarta = await screen.findByRole('button', { name: /^Tarta del día/ })
  expect(tarta).toBeDisabled()
  expect(tarta).toHaveTextContent('Agotado')

  crearPedido.mockRejectedValue(Object.assign(new Error('Arroz meloso de setas está agotado. Quítalo del pedido.'), { status: 409, codigo: 'plato_agotado' }))
  await pulsar(/^Arroz meloso/)
  await pulsar('Añadir')
  await pulsar('Revisar pedido')
  expect(await screen.findByRole('alert')).toHaveTextContent('Arroz meloso de setas está agotado. Quítalo del pedido.')
  expect(leerCarta.mock.calls.length).toBeGreaterThan(1)
})

test('F30: cabecera con la marca, el lema y la mesa', async () => {
  abrirMesa()
  expect(await screen.findByText('Cocina de mercado y tapas')).toBeVisible()
  expect(screen.getByText('Mesa 4')).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Categorías' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Preguntar' })).toHaveAttribute('href', '#asistente')
})

test('F33: el menú del día se elige por platos y viaja en `menus`', async () => {
  abrirMesa()
  await pulsar('Elegir menú')
  const hoja = within(screen.getByRole('dialog'))
  expect(hoja.getByRole('button', { name: 'Añadir menú' })).toBeDisabled()
  expect(hoja.getByRole('radio', { name: /^Tarta del día/ })).toBeDisabled()
  await usuario.click(hoja.getByRole('radio', { name: /^Arroz meloso/ }))
  await usuario.type(hoja.getByLabelText('Nota para cocina (primero)'), 'sin queso')
  await usuario.click(hoja.getByRole('radio', { name: /^Pollo asado/ }))
  await usuario.click(hoja.getByRole('button', { name: 'Añadir menú' }))

  expect(screen.getByText(/Arroz meloso de setas, Pollo asado con limón/)).toBeVisible()
  expect(screen.getByText('13,50 €', { selector: 'span' })).toBeVisible()
  await pulsar('Revisar pedido')
  expect(crearPedido).toHaveBeenCalledExactlyOnceWith({
    mesa: 4, alergenos_marcados: [], sin_ia: false, lineas: [],
    menus: [{ primero: { plato_id: 7, nota: 'sin queso' }, segundo: { plato_id: 12, nota: '' }, postre: null }],
  })
})

test('F34: «La mesa» enseña lo pedido por todos y avisa al camarero', async () => {
  leerPedidoMesa.mockResolvedValue({
    mesa: 4, rondas: 1, total_centimos: 2700, llamadas: [],
    lineas: [{ nombre: 'Arroz meloso de setas', cantidad: 1, importe_centimos: 1500, menu_dia: false }, { nombre: 'Pollo asado con limón', cantidad: 1, importe_centimos: 1200, menu_dia: false }],
  })
  const creada_en = '2026-12-16T13:32:00.000Z'
  llamar.mockResolvedValue({ id: 1, tipo: 'camarero', creada_en })
  abrirMesa()
  await waitFor(() => expect(fijarSesionMesa).toHaveBeenLastCalledWith(SESION))
  await pulsar('La mesa')
  const hoja = within(screen.getByRole('dialog'))
  expect(await hoja.findByText('27,00 €')).toBeVisible()
  expect(leerPedidoMesa).toHaveBeenCalledWith(4)

  await usuario.click(hoja.getByRole('button', { name: 'Llamar al camarero' }))
  expect(llamar).toHaveBeenCalledExactlyOnceWith(4, 'camarero')
  expect(hoja.getByText(`Llamar al camarero · Avisado a las ${hora(creada_en)}`)).toBeVisible()
  expect(hoja.getByRole('button', { name: 'Pedir la cuenta' })).toBeEnabled()
})

test('F35: ES/EN traduce la carta, la comida y los alérgenos, se recuerda y no dice «safe»', async () => {
  const { unmount } = abrirMesa()
  await pulsar('EN')
  expect(screen.getByRole('button', { name: 'My allergies: 0' })).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Does anyone at the table have a food allergy?' })).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Mains' })).toBeVisible()
  const arroz = screen.getByRole('button', { name: /^Creamy mushroom rice/ })
  expect(arroz).toHaveTextContent('Creamy rice with seasonal mushrooms and Parmesan.')
  expect(within(arroz).getByRole('img', { name: 'crustaceans' })).toBeVisible()
  expect(document.documentElement.lang).toBe('en')
  expect(localStorage.getItem('comanda:idioma')).toBe('en')

  await usuario.click(arroz)
  const ficha = within(screen.getByRole('dialog'))
  expect(ficha.getByRole('heading', { name: 'Creamy mushroom rice' })).toBeVisible()
  expect(ficha.getByText('rice, prawn stock (crustaceans)')).toBeVisible()
  await usuario.click(ficha.getByRole('button', { name: 'Close' }))

  await pulsar('Yes, mark them')
  await usuario.click(screen.getByRole('checkbox', { name: 'crustaceans' }))
  await pulsar('Done')
  expect(screen.getByRole('button', { name: /^Roast lemon chicken/ })).toHaveTextContent('Not listed in the recipe card')
  expect(document.body.textContent).not.toMatch(PROHIBIDO)

  unmount()
  abrirMesa()
  expect(await screen.findByRole('button', { name: 'My allergies: 1' })).toBeVisible()
})

test('etapa 10: con el token del QR se une a la mesa, guarda la sesión y al recargar la reutiliza', async () => {
  localStorage.clear()
  const { unmount } = abrirMesa(`/mesa/4?k=${TOKEN}`)
  await waitFor(() => expect(unirseMesa).toHaveBeenCalledExactlyOnceWith(4))
  await waitFor(() => expect(localStorage.getItem('comanda:sesion:4')).toBe(SESION))
  expect(fijarSesionMesa).toHaveBeenLastCalledWith(SESION)
  expect(screen.queryByRole('region', { name: /no está abierta/ })).not.toBeInTheDocument()

  unmount()
  abrirMesa()
  await screen.findByRole('heading', { name: 'Principales' })
  expect(unirseMesa).toHaveBeenCalledTimes(1)
  await revisarPlato(/^Arroz meloso/)
  expect(crearPedido).toHaveBeenCalledTimes(1)
})

test('etapa 10: con la mesa cerrada (409) se ve la carta pero no se pide ni se llama, hasta reintentar con la mesa abierta', async () => {
  unirseMesa.mockRejectedValue(errorApi(409, 'mesa_cerrada', 'La mesa no está abierta.'))
  abrirMesa()
  const aviso = await screen.findByRole('region', { name: 'La mesa aún no está abierta' })
  expect(aviso).toHaveTextContent('Pide al camarero que la abra')
  expect(screen.getByRole('heading', { name: 'Principales' })).toBeVisible()
  expect(document.body.textContent).not.toMatch(PROHIBIDO)

  // Pedir lleva al aviso en vez de crear el borrador; «La mesa» tampoco se abre.
  await pulsar(/^Arroz meloso/)
  await pulsar('Añadir')
  await pulsar('Revisar pedido')
  expect(crearPedido).not.toHaveBeenCalled()
  expect(aviso).toHaveFocus()
  await pulsar('La mesa')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(leerPedidoMesa).not.toHaveBeenCalled()

  // Sigue cerrada: lo dice. Ya abierta: el aviso desaparece y se puede pedir.
  await pulsar('Ya está abierta, reintentar')
  expect(await screen.findByText('Todavía sigue cerrada. Avisa al camarero y vuelve a probar.')).toBeVisible()
  unirseMesa.mockResolvedValue({ sesion: SESION, abierta_en: '2026-12-16T13:00:00.000Z' })
  await pulsar('Ya está abierta, reintentar')
  await waitFor(() => expect(screen.queryByRole('region', { name: 'La mesa aún no está abierta' })).not.toBeInTheDocument())
  expect(localStorage.getItem('comanda:sesion:4')).toBe(SESION)
  await pulsar('Revisar pedido')
  expect(crearPedido).toHaveBeenCalledTimes(1)
})

test('etapa 10: si la sesión deja de valer (403, mesa cobrada) se olvida y se da las gracias', async () => {
  crearPedido.mockImplementation(async () => {
    // Lo que hace api.js al recibir 403 sesion_no_valida con la sesión puesta.
    window.dispatchEvent(new Event('sesion-mesa-cerrada'))
    throw errorApi(403, 'sesion_no_valida', 'La mesa se ha cerrado. Escanea el QR para volver a pedir.')
  })
  abrirMesa()
  await waitFor(() => expect(localStorage.getItem('comanda:sesion:4')).toBe(SESION))
  await pulsar(/^Arroz meloso/)
  await pulsar('Añadir')
  await pulsar('Revisar pedido')
  expect(await screen.findByRole('heading', { name: 'Mesa cerrada. ¡Gracias por tu visita!' })).toBeVisible()
  expect(screen.getByText('Para volver a pedir, escanea el QR de tu mesa.')).toBeVisible()
  expect(localStorage.getItem('comanda:sesion:4')).toBeNull()
  expect(localStorage.getItem('comanda:token:4')).toBeNull()
  expect(fijarSesionMesa).toHaveBeenLastCalledWith(null)
  expect(screen.queryByRole('button', { name: /reintentar/i })).not.toBeInTheDocument()
})

test('etapa 8 y 10: sin el token del QR no se une ni pide, y pide escanear el QR', async () => {
  localStorage.clear()
  abrirMesa()
  expect(await screen.findByText(/escanea el QR de tu mesa/)).toBeVisible()
  expect(unirseMesa).not.toHaveBeenCalled()
  await pulsar(/^Arroz meloso/)
  await pulsar('Añadir')
  await pulsar('Revisar pedido')
  expect(crearPedido).not.toHaveBeenCalled()
})

test('etapa 10: los avisos de la mesa también salen en inglés', async () => {
  localStorage.setItem('comanda:idioma', 'en')
  unirseMesa.mockRejectedValue(errorApi(409, 'mesa_cerrada', 'La mesa no está abierta.'))
  abrirMesa()
  expect(await screen.findByRole('region', { name: 'This table is not open yet' })).toHaveTextContent('Ask the waiter to open it')
  expect(screen.getByRole('button', { name: 'It is open now, try again' })).toBeVisible()
})
