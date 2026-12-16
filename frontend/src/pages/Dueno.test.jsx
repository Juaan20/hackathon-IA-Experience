// Etapa 5: entrar, registro, editor de carta, ajustes y rutas con restaurante.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  entrar, fijarRestaurante, guardarClave, guardarClaveCocina, guardarPlato, hayClave, leerCarta, leerCartaDueno, leerCocina, leerCuenta, registrar,
} from '../api.js'
import { CARTA } from '../datosPrueba.js'
import Ajustes from './Ajustes.jsx'
import Cocina from './Cocina.jsx'
import EditorCarta from './EditorCarta.jsx'
import Entrar from './Entrar.jsx'
import Mesa from './Mesa.jsx'

vi.mock('../api.js')

const CUENTA = { email: 'ana@ejemplo.test', restaurante: { id: 'k3m9x2qa', nombre: 'Casa Ana', mesas: 3, clave_cocina_creada: false, cocina_usuario: null } }
const CARTA_DUENO = {
  ...CARTA,
  restaurante_id: 'k3m9x2qa',
  restaurante: 'Casa Ana',
  categorias: [{ id: 6, nombre: 'Entrantes', orden: 1 }, { id: 7, nombre: 'Arroces', orden: 2 }],
  platos: [],
}

beforeEach(() => {
  leerCuenta.mockResolvedValue(CUENTA)
  leerCartaDueno.mockResolvedValue(CARTA_DUENO)
})

const sinSesion = () => leerCuenta.mockRejectedValue(Object.assign(new Error('caducada'), { status: 401, codigo: 'sesion_no_valida' }))

const abrir = (ruta, rutas) => render(
  <MemoryRouter initialEntries={[ruta]}>
    <Routes>
      {rutas}
      <Route path="/dueno/carta" element={<p>Editor abierto</p>} />
      <Route path="/panel" element={<p>Panel abierto</p>} />
    </Routes>
  </MemoryRouter>,
)

test('la portada / es el login', async () => {
  sinSesion()
  abrir('/', <Route path="/" element={<Entrar />} />)
  expect(await screen.findByRole('heading', { name: 'Entra en tu restaurante' })).toBeVisible()
  expect(screen.getByLabelText('Email')).toBeVisible()
  expect(screen.queryByText(/demo/i)).not.toBeInTheDocument()
})

test('con la sesión ya abierta, la portada lleva directo al panel', async () => {
  abrir('/', <Route path="/" element={<Entrar />} />)
  expect(await screen.findByText('Panel abierto')).toBeVisible()
})

test('entrar desde la portada lleva al panel', async () => {
  sinSesion()
  entrar.mockResolvedValue(CUENTA)
  abrir('/', <Route path="/" element={<Entrar />} />)
  await userEvent.type(await screen.findByLabelText('Email'), 'tecnara.grupo04@gmail.com')
  await userEvent.type(screen.getByLabelText('Contraseña'), '1234')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(entrar).toHaveBeenCalledExactlyOnceWith({ email: 'tecnara.grupo04@gmail.com', password: '1234' })
  expect(await screen.findByText('Panel abierto')).toBeVisible()
})

test('entrar manda email y contraseña y vuelve a la página de la que venía', async () => {
  sinSesion()
  entrar.mockResolvedValue(CUENTA)
  abrir('/entrar?volver=/panel', <Route path="/entrar" element={<Entrar />} />)
  await userEvent.type(await screen.findByLabelText('Email'), 'ana@ejemplo.test')
  await userEvent.type(screen.getByLabelText('Contraseña'), 'contrasena-segura')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(entrar).toHaveBeenCalledExactlyOnceWith({ email: 'ana@ejemplo.test', password: 'contrasena-segura' })
  expect(await screen.findByText('Panel abierto')).toBeVisible()
})

test('entrar con datos incorrectos enseña el error de la API', async () => {
  sinSesion()
  entrar.mockRejectedValue(Object.assign(new Error('El email o la contraseña no son correctos.'), { status: 401, codigo: 'credenciales_incorrectas' }))
  abrir('/entrar', <Route path="/entrar" element={<Entrar />} />)
  await userEvent.type(await screen.findByLabelText('Email'), 'ana@ejemplo.test')
  await userEvent.type(screen.getByLabelText('Contraseña'), 'otra')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('El email o la contraseña no son correctos.')
})

test('el registro manda las mesas como número y abre el editor', async () => {
  sinSesion()
  registrar.mockResolvedValue(CUENTA)
  abrir('/registro', <Route path="/registro" element={<Entrar nueva />} />)
  await userEvent.type(await screen.findByLabelText('Email'), 'ana@ejemplo.test')
  await userEvent.type(screen.getByLabelText('Contraseña'), 'contrasena-segura')
  await userEvent.type(screen.getByLabelText('Nombre del restaurante'), 'Casa Ana')
  await userEvent.clear(screen.getByLabelText('Número de mesas'))
  await userEvent.type(screen.getByLabelText('Número de mesas'), '12')
  await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
  expect(registrar).toHaveBeenCalledExactlyOnceWith({ email: 'ana@ejemplo.test', password: 'contrasena-segura', restaurante: 'Casa Ana', mesas: 12 })
  expect(await screen.findByText('Editor abierto')).toBeVisible()
})

test('el editor crea un plato con ingredientes, alérgenos, trazas y precio en céntimos', async () => {
  guardarPlato.mockResolvedValue({})
  render(<MemoryRouter><EditorCarta /></MemoryRouter>)
  const arroces = await screen.findByRole('region', { name: 'Arroces' })
  await userEvent.click(within(arroces).getByRole('button', { name: 'Añadir plato' }))

  await userEvent.type(screen.getByLabelText('Nombre'), 'Arroz negro')
  await userEvent.type(screen.getByLabelText('Precio (€)'), '16,50')
  await userEvent.click(screen.getByRole('button', { name: 'Añadir ingrediente' }))
  await userEvent.type(screen.getByLabelText('Ingrediente 1'), 'tinta de calamar')
  const ingredientes = screen.getByRole('region', { name: 'Ingredientes' })
  await userEvent.click(within(ingredientes).getByText(/^Alérgenos:/))
  await userEvent.click(within(ingredientes).getByLabelText('moluscos'))
  await userEvent.click(screen.getByText(/^Posibles trazas:/))
  await userEvent.click(within(screen.getByRole('group', { name: 'Posibles trazas' })).getByLabelText('crustáceos'))
  await userEvent.click(screen.getByLabelText(/Ficha revisada/))
  await userEvent.click(screen.getByRole('button', { name: 'Crear plato' }))

  expect(guardarPlato).toHaveBeenCalledExactlyOnceWith({
    nombre: 'Arroz negro', categoria_id: 7, precio_centimos: 1650, coste_centimos: null, descripcion: '',
    ingredientes: [{ nombre: 'tinta de calamar', alergenos: ['moluscos'] }], trazas: ['crustaceos'], ficha_revisada: true,
  }, null)
  expect(leerCartaDueno).toHaveBeenCalledTimes(2) // vuelve a leer la carta tras guardar
})

test('un precio que no es un número no se envía', async () => {
  render(<MemoryRouter><EditorCarta /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: 'Nuevo plato' }))
  await userEvent.type(screen.getByLabelText('Nombre'), 'Arroz negro')
  await userEvent.type(screen.getByLabelText('Precio (€)'), 'doce')
  await userEvent.click(screen.getByRole('button', { name: 'Crear plato' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Escribe el precio en euros')
  expect(guardarPlato).not.toHaveBeenCalled()
})

test('ajustes crea la cuenta de cocina, enseña su enlace y un QR por mesa con la URL del restaurante', async () => {
  guardarClaveCocina.mockResolvedValue({ ok: true })
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  expect(await screen.findByLabelText('Usuario de cocina')).toBeVisible()
  expect(screen.queryByText('Enlace de cocina')).not.toBeInTheDocument()

  leerCuenta.mockResolvedValue({ ...CUENTA, restaurante: { ...CUENTA.restaurante, clave_cocina_creada: true, cocina_usuario: 'cocina-ana' } })
  await userEvent.type(screen.getByLabelText('Usuario de cocina'), 'cocina-ana')
  await userEvent.type(screen.getByLabelText('Contraseña de cocina'), '1234')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar cuenta de cocina' }))
  expect(guardarClaveCocina).toHaveBeenCalledExactlyOnceWith({ usuario: 'cocina-ana', clave: '1234' })
  expect(await screen.findByText(/Cuenta de cocina guardada/)).toBeVisible()
  expect(screen.getByLabelText('Enlace de cocina')).toHaveTextContent(`${window.location.origin}/r/k3m9x2qa/cocina`)
  expect(screen.getByRole('link', { name: 'Abrir la cocina' })).toHaveAttribute('href', '/r/k3m9x2qa/cocina')
  expect(screen.getAllByRole('link', { name: /^Abrir la mesa/ }).map((a) => a.getAttribute('href')))
    .toEqual(['/r/k3m9x2qa/mesa/1', '/r/k3m9x2qa/mesa/2', '/r/k3m9x2qa/mesa/3'])
})

test('/r/:rid/mesa/:n usa ese restaurante y las categorías de su carta', async () => {
  leerCarta.mockResolvedValue(CARTA)
  render(<MemoryRouter initialEntries={['/r/k3m9x2qa/mesa/2']}><Routes><Route path="/r/:rid/mesa/:n" element={<Mesa />} /></Routes></MemoryRouter>)
  expect(await screen.findByRole('heading', { name: 'Postres' })).toBeVisible()
  expect(fijarRestaurante).toHaveBeenCalledWith('k3m9x2qa')
  expect(screen.getByRole('link', { name: 'Principales' })).toHaveAttribute('href', '#categoria-2')
})

test('el enlace de cocina pide usuario y contraseña, sin la cuenta del dueño', async () => {
  hayClave.mockReturnValue(false)
  leerCarta.mockResolvedValue({ ...CARTA, restaurante: 'Casa Ana' })
  leerCocina.mockResolvedValue({ pedidos: [] })
  render(<MemoryRouter initialEntries={['/r/k3m9x2qa/cocina']}><Routes><Route path="/r/:rid/cocina" element={<Cocina />} /></Routes></MemoryRouter>)
  await userEvent.type(screen.getByLabelText('Usuario'), 'cocina-ana')
  await userEvent.type(screen.getByLabelText('Contraseña'), '1234')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(guardarClave).toHaveBeenCalledExactlyOnceWith('cocina-ana', '1234')
  expect(await screen.findByText(/Sin comandas/)).toBeVisible()
  expect(leerCuenta).not.toHaveBeenCalled()
})

test('la cocina no tiene botón de reiniciar', async () => {
  hayClave.mockReturnValue(true)
  leerCarta.mockResolvedValue({ ...CARTA, restaurante: 'Casa Ana' })
  leerCocina.mockResolvedValue({ pedidos: [] })
  render(<MemoryRouter initialEntries={['/r/k3m9x2qa/cocina']}><Routes><Route path="/r/:rid/cocina" element={<Cocina />} /></Routes></MemoryRouter>)
  expect(await screen.findByText(/Sin comandas/)).toBeVisible()
  expect(fijarRestaurante).toHaveBeenCalledWith('k3m9x2qa')
  expect(screen.queryByRole('button', { name: /Reiniciar/ })).not.toBeInTheDocument()
})
