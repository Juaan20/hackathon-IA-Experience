// Etapa 9 (plan 17): TPV con su código, plano de mesas, mesas que necesitan atención y ticket para cobrar.
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  abrirMesaTpv, atenderLlamadaTpv, cerrarMesaTpv, cobrarTpv, fijarRestaurante, guardarClave, hayClave, leerCarta, leerCuentaTpv, leerPuesto,
  leerSalaTpv,
} from '../api.js'
import { pitar } from '../components/cocina/pitido.js'
import App from '../App.jsx'
import { CARTA } from '../datosPrueba.js'
import { hora } from '../formato.js'
import Tpv from './Tpv.jsx'

vi.mock('../api.js')
vi.mock('../components/cocina/pitido.js', async (original) => ({ ...(await original()), pitar: vi.fn(), prepararSonido: vi.fn() }))

const libre = (mesa) => ({ mesa, estado: 'libre', total_centimos: 0, rondas: 0, desde: null, espera_minutos: null, llamadas: [] })
const SALA = {
  zonas: [
    { nombre: 'Comedor', mesas: [libre(1), { ...libre(2), estado: 'comiendo', total_centimos: 2350, rondas: 2, desde: '2026-12-16T12:10:00.000Z' }] },
    {
      nombre: 'Terraza',
      mesas: [{
        mesa: 3, estado: 'esperando', total_centimos: 1850, rondas: 1, desde: '2026-12-16T12:30:00.000Z', espera_minutos: 12,
        llamadas: [{ id: 5, tipo: 'cuenta', creada_en: '2026-12-16T12:40:00.000Z' }],
      }],
    },
  ],
}
const CUENTA_2 = {
  mesa: 2, rondas: 2, sin_servir: 1, base_centimos: 2136, iva_centimos: 214, total_centimos: 2350,
  lineas: [
    { plato_id: 19, nombre: 'Caña de cerveza', cantidad: 2, precio_centimos: 250, importe_centimos: 500 },
    { plato_id: 9, nombre: 'Entrecot con patatas', cantidad: 1, precio_centimos: 1850, importe_centimos: 1850 },
  ],
}

beforeEach(() => {
  hayClave.mockReturnValue(true)
  leerPuesto.mockResolvedValue({ id: 7, tipo: 'tpv', nombre: 'TPV 1' })
  leerCarta.mockResolvedValue({ ...CARTA, restaurante: 'Casa Ana' })
  leerSalaTpv.mockResolvedValue(SALA)
})

const abrir = (ruta = '/r/k3m9x2qa/tpv') => render(
  <MemoryRouter initialEntries={[ruta]}>
    <Routes>
      <Route path="/r/:rid/tpv" element={<Tpv />} />
      <Route path="/tpv" element={<Tpv />} />
    </Routes>
  </MemoryRouter>,
)

test('sin código pide el del TPV, con sus propios textos, y lo comprueba con /puesto', async () => {
  hayClave.mockReturnValue(false)
  abrir()
  expect(hayClave).toHaveBeenCalledWith('tpv')
  expect(fijarRestaurante).toHaveBeenCalledWith('k3m9x2qa')
  expect(screen.getByRole('heading', { name: 'Acceso del TPV' })).toBeVisible()
  await userEvent.type(screen.getByLabelText('Código'), 'tpv1demo')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(guardarClave).toHaveBeenCalledExactlyOnceWith('tpv1demo', 'tpv')
  expect(leerPuesto).toHaveBeenCalledWith('tpv')
  expect(await screen.findByRole('heading', { level: 1, name: /TPV 1/ })).toBeVisible()
})

test('un código que no es de TPV se rechaza con un mensaje claro', async () => {
  hayClave.mockReturnValue(false)
  leerPuesto.mockRejectedValue(Object.assign(new Error('Clave incorrecta'), { status: 401, codigo: 'clave_incorrecta' }))
  abrir()
  await userEvent.type(screen.getByLabelText('Código'), 'cocina1234')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('El código no es correcto')
  expect(leerSalaTpv).not.toHaveBeenCalled()
})

test('arriba el nombre del puesto y el restaurante; el plano por zonas con estado en texto, total y llamadas', async () => {
  abrir()
  expect(await screen.findByRole('heading', { level: 1, name: 'TPV 1 Casa Ana' })).toBeVisible()
  const terraza = await screen.findByRole('region', { name: 'Terraza' })
  expect(within(terraza).getByRole('button', { name: /^Mesa 3\. Esperando comida · 12 min\. 18,50\s€\. Pide la cuenta$/ })).toBeVisible()
  const comedor = screen.getByRole('region', { name: 'Comedor' })
  expect(within(comedor).getByRole('button', { name: 'Mesa 1. Libre' })).toBeVisible()
  expect(screen.getByRole('list', { name: 'Leyenda de la sala' })).toHaveTextContent(/Libre.*Esperando comida.*Para servir.*Comiendo.*Te llama\s*1/)
  // Mesas que necesitan atención: la llamada de la mesa 3.
  const atencion = screen.getByRole('region', { name: /Mesas que necesitan atención/ })
  expect(within(atencion).getByRole('button', { name: /Mesa 3.*Pide la cuenta/ })).toBeVisible()
  // Antes de elegir mesa, el ticket invita a elegir una.
  expect(screen.getByRole('complementary', { name: 'Ticket' })).toHaveTextContent('Elige una mesa')
  // Solo cobra: no hay nada para pedir.
  expect(screen.queryByRole('button', { name: /Añadir|Pedir/ })).not.toBeInTheDocument()
})

test('la leyenda cuenta todas las llamadas pendientes, no solo las mesas que llaman', async () => {
  leerSalaTpv.mockResolvedValue({
    zonas: [{
      nombre: 'Comedor',
      mesas: [
        {
          ...libre(1),
          llamadas: [
            { id: 1, tipo: 'camarero', creada_en: '2026-12-16T12:40:00.000Z' },
            { id: 2, tipo: 'cuenta', creada_en: '2026-12-16T12:41:00.000Z' },
          ],
        },
        { ...libre(2), llamadas: [{ id: 3, tipo: 'camarero', creada_en: '2026-12-16T12:42:00.000Z' }] },
      ],
    }],
  })
  abrir()
  const leyenda = await screen.findByRole('list', { name: 'Leyenda de la sala' })
  expect(leyenda).toHaveTextContent(/Te llama\s*3/)
})

test('sin llamadas lo dice', async () => {
  leerSalaTpv.mockResolvedValue({ zonas: [{ nombre: 'Sala', mesas: [libre(1)] }] })
  abrir()
  expect(await screen.findByText(/Ninguna mesa te llama/)).toBeVisible()
})

test('tocar una llamada abre el ticket de esa mesa y «Atendida» la quita', async () => {
  atenderLlamadaTpv.mockResolvedValue({ ok: true })
  leerCuentaTpv.mockResolvedValue({ ...CUENTA_2, mesa: 3, sin_servir: 0, lineas: [CUENTA_2.lineas[1]], base_centimos: 1682, iva_centimos: 168, total_centimos: 1850 })
  abrir()
  const atencion = await screen.findByRole('region', { name: /Mesas que necesitan atención/ })
  await userEvent.click(await within(atencion).findByRole('button', { name: /Mesa 3/ }))
  const ticket = screen.getByRole('complementary', { name: 'Ticket · Mesa 3' })
  expect(leerCuentaTpv).toHaveBeenCalledWith(3)
  expect(await within(ticket).findByText('Entrecot con patatas')).toBeVisible()
  expect(within(ticket).getByText('La mesa te llama')).toBeVisible()
  await userEvent.click(within(ticket).getByRole('button', { name: 'Marcar como atendida: Pide la cuenta' }))
  expect(atenderLlamadaTpv).toHaveBeenCalledExactlyOnceWith(5)
  await waitFor(() => expect(within(ticket).queryByText('La mesa te llama')).not.toBeInTheDocument())
})

test('el ticket enseña líneas, base, IVA y total; cobrar con tarjeta deja la mesa libre y permite imprimir', async () => {
  leerCuentaTpv.mockResolvedValue(CUENTA_2)
  cobrarTpv.mockImplementation(async (mesa, metodo) => ({
    ...CUENTA_2, id: 41, metodo, cobrado_en: '2026-12-16T13:30:00.000Z', puesto: { id: 7, nombre: 'TPV 1' },
  }))
  abrir()
  await userEvent.click(await screen.findByRole('button', { name: /^Mesa 2\. Comiendo/ }))
  const ticket = screen.getByRole('complementary', { name: 'Ticket · Mesa 2' })
  expect(await within(ticket).findByRole('row', { name: /Entrecot con patatas 18,50\s€/ })).toBeVisible()
  expect(ticket).toHaveTextContent(/Base imponible21,36\s€/)
  expect(ticket).toHaveTextContent(/IVA \(10 %\)2,14\s€/)
  expect(ticket).toHaveTextContent(/Total23,50\s€/)
  expect(within(ticket).getByText(/1 ronda sin servir/)).toBeVisible()
  expect(within(ticket).getByRole('button', { name: 'Cobrar en efectivo' })).toHaveTextContent('Efectivo')

  await userEvent.click(within(ticket).getByRole('button', { name: 'Cobrar con tarjeta' }))
  expect(cobrarTpv).toHaveBeenCalledExactlyOnceWith(2, 'tarjeta')
  expect(await within(ticket).findByText(/Cobrado con tarjeta/)).toBeVisible()
  expect(within(ticket).getByRole('button', { name: 'Imprimir ticket' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Mesa 2. Libre' })).toBeInTheDocument()
})

test('pita al entrar una llamada nueva (no en la primera carga) y el sonido se puede apagar', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  abrir()
  await screen.findByRole('region', { name: 'Terraza' })
  expect(pitar).not.toHaveBeenCalled()

  leerSalaTpv.mockResolvedValue({
    zonas: [{ nombre: 'Comedor', mesas: [{ ...libre(1), llamadas: [{ id: 9, tipo: 'camarero', creada_en: '2026-12-16T12:50:00.000Z' }] }] }],
  })
  await act(() => vi.advanceTimersByTimeAsync(3000))
  await waitFor(() => expect(pitar).toHaveBeenCalledTimes(1))

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(screen.getByRole('button', { name: 'Sonido sí' }))
  expect(screen.getByRole('button', { name: 'Sonido no' })).toBeVisible()
  expect(localStorage.getItem('comanda:sonido')).toBe('no')
})

test('/tpv es el TPV del restaurante de prueba', async () => {
  abrir('/tpv')
  expect(await screen.findByRole('region', { name: 'Terraza' })).toBeVisible()
  expect(fijarRestaurante).toHaveBeenCalledWith(undefined)
})

test('los enlaces antiguos de barra llevan al TPV del mismo restaurante (la barra se lleva desde el TPV)', async () => {
  render(<MemoryRouter initialEntries={['/r/k3m9x2qa/barra']}><App /></MemoryRouter>)
  expect(await screen.findByRole('heading', { level: 1, name: /TPV 1/ })).toBeVisible()
  expect(fijarRestaurante).toHaveBeenCalledWith('k3m9x2qa')
  expect(hayClave).toHaveBeenCalledWith('tpv')
})

// Etapa 10 (plan 18): sesiones de mesa.
const ABIERTA_EN = '2026-12-16T13:05:00.000Z'
const CUENTA_VACIA = { mesa: 1, rondas: 0, sin_servir: 0, base_centimos: 0, iva_centimos: 0, total_centimos: 0, lineas: [] }

test('etapa 10: «Abrir mesa» en el plano abre la mesa libre y la ficha dice cuántos móviles y desde cuándo', async () => {
  abrirMesaTpv.mockResolvedValue({ id: 1, mesa: 1, abierta_en: ABIERTA_EN, abierta_por: 'tpv', moviles: 0 })
  abrir()
  const comedor = await screen.findByRole('region', { name: 'Comedor' })
  // Solo las mesas libres y sin abrir tienen el botón.
  expect(within(comedor).queryByRole('button', { name: 'Abrir la mesa 2' })).not.toBeInTheDocument()
  await userEvent.click(within(comedor).getByRole('button', { name: 'Abrir la mesa 1' }))
  expect(abrirMesaTpv).toHaveBeenCalledExactlyOnceWith(1)
  expect(await within(comedor).findByRole('button', { name: `Mesa 1. Abierta · 0 móviles · desde las ${hora(ABIERTA_EN)}` })).toBeVisible()
  expect(within(comedor).queryByRole('button', { name: 'Abrir la mesa 1' })).not.toBeInTheDocument()
  expect(screen.getByRole('list', { name: 'Leyenda de la sala' })).toHaveTextContent(/Abierta1/)
})

test('etapa 10: el ticket de una mesa abierta con cuenta dice que se cierra al cobrar, y al cobrar queda cerrada', async () => {
  const sesion = { abierta_en: ABIERTA_EN, abierta_por: 'qr', moviles: 3 }
  leerSalaTpv.mockResolvedValue({ zonas: [{ nombre: 'Comedor', mesas: [{ ...SALA.zonas[0].mesas[1], sesion }] }] })
  leerCuentaTpv.mockResolvedValue(CUENTA_2)
  cobrarTpv.mockResolvedValue({ ...CUENTA_2, id: 42, metodo: 'efectivo', cobrado_en: '2026-12-16T13:40:00.000Z', puesto: { id: 7, nombre: 'TPV 1' } })
  abrir()
  await userEvent.click(await screen.findByRole('button', { name: /^Mesa 2\. Comiendo.*Abierta · 3 móviles/ }))
  const ticket = screen.getByRole('complementary', { name: 'Ticket · Mesa 2' })
  const zonaSesion = within(ticket).getByRole('region', { name: 'Sesión de la mesa' })
  expect(zonaSesion).toHaveTextContent(`Abierta · 3 móviles · desde las ${hora(ABIERTA_EN)}`)
  expect(zonaSesion).toHaveTextContent('al escanear el QR')
  expect(within(zonaSesion).queryByRole('button', { name: 'Cerrar mesa' })).not.toBeInTheDocument()
  expect(zonaSesion).toHaveTextContent('Al cobrar la cuenta, la mesa se cierra sola.')

  await userEvent.click(within(ticket).getByRole('button', { name: 'Cobrar en efectivo' }))
  expect(await within(ticket).findByText(/La mesa queda cerrada/)).toBeVisible()
  expect(zonaSesion).toHaveTextContent('Mesa cerrada')
  expect(within(zonaSesion).getByRole('button', { name: 'Abrir mesa' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Mesa 2. Libre' })).toBeInTheDocument()
})

test('etapa 10: «Cerrar mesa» con la mesa abierta y sin nada pendiente; si queda cuenta, pide cobrarla antes', async () => {
  leerSalaTpv.mockResolvedValue({ zonas: [{ nombre: 'Comedor', mesas: [{ ...libre(1), sesion: { abierta_en: ABIERTA_EN, abierta_por: 'tpv', moviles: 2 } }] }] })
  leerCuentaTpv.mockResolvedValue(CUENTA_VACIA)
  cerrarMesaTpv.mockRejectedValueOnce(Object.assign(new Error('La mesa tiene una cuenta pendiente.'), { status: 409, codigo: 'cuenta_pendiente' }))
  cerrarMesaTpv.mockResolvedValue({ ok: true })
  abrir()
  await userEvent.click(await screen.findByRole('button', { name: /^Mesa 1\. Abierta · 2 móviles/ }))
  const zonaSesion = within(screen.getByRole('complementary', { name: 'Ticket · Mesa 1' })).getByRole('region', { name: 'Sesión de la mesa' })

  await userEvent.click(within(zonaSesion).getByRole('button', { name: 'Cerrar mesa' }))
  expect(cerrarMesaTpv).toHaveBeenCalledWith(1)
  expect(await within(zonaSesion).findByRole('alert')).toHaveTextContent('Cobra la cuenta antes de cerrar')

  await userEvent.click(within(zonaSesion).getByRole('button', { name: 'Cerrar mesa' }))
  expect(await within(zonaSesion).findByText('Mesa cerrada')).toBeVisible()
  expect(within(zonaSesion).queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Mesa 1. Libre' })).toBeInTheDocument()
})
