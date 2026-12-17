// Etapa 5: entrar, registro, editor de carta, ajustes y rutas con restaurante.
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  borrarPuesto, cambiarPuesto, crearCategoria, crearPuesto, entrar, fijarRestaurante, guardarClave, guardarMenuDia, guardarPlato, guardarRestaurante,
  guardarZonas, hayClave, leerCarta, leerCartaDueno, leerCocina, leerCuenta, leerEnlacesMesas, leerMenuDia, leerPuesto, leerPuestos, marcarAgotado, quitarLogo,
  registrar, reiniciarDemo, renombrarCategoria, salir, subirLogo, sugerirPlato,
} from '../api.js'
import { CARTA } from '../datosPrueba.js'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import Ajustes from './Ajustes.jsx'
import Cocina from './Cocina.jsx'
import EditorCarta from './EditorCarta.jsx'
import Entrar from './Entrar.jsx'
import Mesa from './Mesa.jsx'

vi.mock('../api.js')
vi.mock('../reducirFoto.js', () => ({ reducirFoto: vi.fn(async () => 'data:image/jpeg;base64,AAAA') }))

const CUENTA = { email: 'ana@ejemplo.test', restaurante: { id: 'k3m9x2qa', nombre: 'Casa Ana', mesas: 3, clave_cocina_creada: false } }
const CARTA_DUENO = {
  ...CARTA,
  restaurante_id: 'k3m9x2qa',
  restaurante: 'Casa Ana',
  categorias: [{ id: 6, nombre: 'Entrantes', orden: 1, destino: 'cocina' }, { id: 7, nombre: 'Arroces', orden: 2, destino: 'cocina' }],
  platos: [],
}
// Carta con platos (los de datosPrueba): Principales y Postres. La Tarta del día está agotada, como en el seed.
const CARTA_CON_PLATOS = {
  ...CARTA_DUENO,
  categorias: CARTA.categorias.map((c) => ({ ...c, destino: 'cocina' })),
  platos: CARTA.platos.map((p) => ({ ...p, coste_centimos: null, agotado: p.id === 14 })),
}
const MENU_VACIO = { activo: false, precio_centimos: 1350, descripcion: '', primeros: [], segundos: [], postres: [] }
// Etapa 9: puestos de trabajo (plan 17.3).
const PUESTOS = [
  { id: 1, tipo: 'tpv', nombre: 'TPV 1', con_codigo: false, ruta: '/r/k3m9x2qa/tpv' },
  { id: 2, tipo: 'cocina', nombre: 'Cocina', con_codigo: true, ruta: '/r/k3m9x2qa/cocina' },
  { id: 3, tipo: 'cocina', nombre: 'Cocina terraza', con_codigo: true, ruta: '/r/k3m9x2qa/cocina' },
]

beforeEach(() => {
  leerCuenta.mockResolvedValue(CUENTA)
  leerCartaDueno.mockResolvedValue(CARTA_DUENO)
  leerEnlacesMesas.mockResolvedValue([1, 2, 3].map((mesa) => ({ mesa, ruta: `/r/k3m9x2qa/mesa/${mesa}` })))
  leerMenuDia.mockResolvedValue(MENU_VACIO)
  leerPuestos.mockResolvedValue(PUESTOS)
  sugerirPlato.mockResolvedValue({ modo: 'recetario', plato_detectado: null, descripcion: '', ingredientes: [], trazas: [] })
})

const abrirEditor = (ver = 'carta') => render(<MemoryRouter initialEntries={[`/dueno/carta${ver ? `?ver=${ver}` : ''}`]}><EditorCarta /></MemoryRouter>)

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

test('la pantalla de entrada muestra el formulario de login', async () => {
  sinSesion()
  abrir('/', <Route path="/" element={<Entrar />} />)
  expect(await screen.findByRole('heading', { name: 'Entra en tu restaurante' })).toBeVisible()
  expect(screen.getByLabelText('Email')).toBeVisible()
  expect(screen.queryByText(/demo/i)).not.toBeInTheDocument()
})

test('con la sesión ya abierta, la pantalla de entrada lleva directo al panel', async () => {
  abrir('/', <Route path="/" element={<Entrar />} />)
  expect(await screen.findByText('Panel abierto')).toBeVisible()
})

test('entrar desde la pantalla de entrada lleva al panel', async () => {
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
  abrirEditor()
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
    vegano: false, vegetariano: false,
  }, null)
  expect(leerCartaDueno).toHaveBeenCalledTimes(2) // vuelve a leer la carta tras guardar
})

test('el editor guarda la dieta: vegano implica vegetariano', async () => {
  guardarPlato.mockResolvedValue({ id: 50 })
  abrirEditor()
  await userEvent.click(await screen.findByRole('button', { name: 'Nuevo plato' }))
  await userEvent.type(screen.getByLabelText('Nombre'), 'Tortilla')
  await userEvent.type(screen.getByLabelText('Precio (€)'), '8,00')
  await userEvent.click(screen.getByLabelText('Vegano'))
  expect(screen.getByLabelText('Vegetariano')).toBeChecked()
  await userEvent.click(screen.getByRole('button', { name: 'Crear plato' }))
  expect(guardarPlato).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ vegano: true, vegetariano: true }), null)
})

test('un precio que no es un número no se envía', async () => {
  abrirEditor()
  await userEvent.click(await screen.findByRole('button', { name: 'Nuevo plato' }))
  await userEvent.type(screen.getByLabelText('Nombre'), 'Arroz negro')
  await userEvent.type(screen.getByLabelText('Precio (€)'), 'doce')
  await userEvent.click(screen.getByRole('button', { name: 'Crear plato' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Escribe el precio en euros')
  expect(guardarPlato).not.toHaveBeenCalled()
})

test('Ajustes: puestos de trabajo con su icono, su enlace, si tienen código y sin la contraseña única de cocina', async () => {
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const seccion = await screen.findByRole('region', { name: 'Puestos de trabajo' })
  expect(seccion).toHaveTextContent('Cada puesto entra con su enlace y su propio código')
  expect(seccion).toHaveTextContent('Los códigos tienen que ser distintos')
  expect(seccion).toHaveTextContent('el TPV cobra las mesas, atiende las llamadas y lleva la barra, y cocina ve sus comandas')
  const lista = await within(seccion).findByRole('list', { name: 'Puestos' })
  expect(within(seccion).queryByRole('button', { name: 'Añadir barra' })).not.toBeInTheDocument()
  expect(within(seccion).getByRole('button', { name: 'Añadir cocina' })).toBeVisible()
  expect(within(lista).getAllByRole('heading').map((h) => h.textContent)).toEqual(['TPV 1', 'Cocina', 'Cocina terraza'])

  const tpv = within(lista).getByRole('listitem', { name: 'TPV 1' })
  expect(within(tpv).getByLabelText('Enlace de TPV 1')).toHaveTextContent(`${window.location.origin}/r/k3m9x2qa/tpv`)
  expect(within(tpv).getByRole('link', { name: /Abrir el TPV/ })).toHaveAttribute('href', '/r/k3m9x2qa/tpv')
  expect(within(tpv).getByRole('button', { name: 'Copiar enlace de TPV 1' })).toBeVisible()
  expect(tpv).toHaveTextContent('Sin código: aún no puede entrar')
  expect(within(tpv).getByRole('button', { name: 'Poner código de TPV 1' })).toBeVisible()
  // Es el único TPV: no se puede quitar.
  expect(within(tpv).getByRole('button', { name: 'Quitar TPV 1' })).toBeDisabled()
  expect(tpv).toHaveTextContent('Es el único TPV: no se puede quitar.')

  const cocina = within(lista).getByRole('listitem', { name: 'Cocina' })
  expect(cocina).toHaveTextContent('Con código')
  expect(within(cocina).getByRole('link', { name: /Abrir la cocina/ })).toHaveAttribute('href', '/r/k3m9x2qa/cocina')
  expect(screen.queryByLabelText('Contraseña de cocina')).not.toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Cerrar sesión' }).length).toBeGreaterThan(0)
})

test('Ajustes: cambiar el código de un puesto; si se repite, lo explica', async () => {
  cambiarPuesto.mockRejectedValueOnce(Object.assign(new Error('Ese código ya existe'), { status: 409, codigo: 'clave_repetida' }))
  cambiarPuesto.mockResolvedValueOnce({ ...PUESTOS[1] })
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const cocina = await screen.findByRole('listitem', { name: 'Cocina' })
  await userEvent.click(within(cocina).getByRole('button', { name: 'Cambiar código de Cocina' }))
  const campoCodigo = within(cocina).getByLabelText('Nuevo código de Cocina')
  await userEvent.type(campoCodigo, 'cocina1234')
  await userEvent.click(within(cocina).getByRole('button', { name: 'Guardar código' }))
  expect(cambiarPuesto).toHaveBeenCalledWith(2, { clave: 'cocina1234' })
  expect(await within(cocina).findByRole('alert')).toHaveTextContent('Ese código ya lo usa otro puesto')

  await userEvent.clear(campoCodigo)
  await userEvent.type(campoCodigo, 'cocina-nueva-1')
  await userEvent.click(within(cocina).getByRole('button', { name: 'Guardar código' }))
  expect(cambiarPuesto).toHaveBeenLastCalledWith(2, { clave: 'cocina-nueva-1' })
  expect(await within(cocina).findByRole('status')).toHaveTextContent('Cocina tendrá que escribir el nuevo')
})

test('Ajustes: añadir un TPV con nombre y código, renombrar y quitar', async () => {
  crearPuesto.mockResolvedValue({ id: 4, tipo: 'tpv', nombre: 'TPV 2', con_codigo: true, ruta: '/r/k3m9x2qa/tpv' })
  cambiarPuesto.mockResolvedValue({ ...PUESTOS[2], nombre: 'Cocina patio' })
  borrarPuesto.mockResolvedValue({ ok: true })
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: 'Añadir TPV' }))
  const form = screen.getByRole('form', { name: 'Nuevo puesto: TPV' })
  expect(within(form).getByLabelText('Nombre')).toHaveValue('TPV 2')
  await userEvent.type(within(form).getByLabelText('Código'), 'tpv2-mostrador')
  await userEvent.click(within(form).getByRole('button', { name: 'Añadir puesto' }))
  expect(crearPuesto).toHaveBeenCalledExactlyOnceWith({ tipo: 'tpv', nombre: 'TPV 2', clave: 'tpv2-mostrador' })
  await waitFor(() => expect(leerPuestos).toHaveBeenCalledTimes(2))

  const terraza = screen.getByRole('listitem', { name: 'Cocina terraza' })
  await userEvent.click(within(terraza).getByRole('button', { name: 'Cambiar nombre de Cocina terraza' }))
  const nombre = within(terraza).getByLabelText('Nombre del puesto')
  await userEvent.clear(nombre)
  await userEvent.type(nombre, 'Cocina patio')
  await userEvent.click(within(terraza).getByRole('button', { name: 'Guardar nombre' }))
  expect(cambiarPuesto).toHaveBeenCalledExactlyOnceWith(3, { nombre: 'Cocina patio' })
})

test('Ajustes: quitar un puesto pide confirmación y enseña el error «ultimo_puesto»', async () => {
  leerPuestos.mockResolvedValue([...PUESTOS, { id: 4, tipo: 'tpv', nombre: 'TPV 2', con_codigo: true, ruta: '/r/k3m9x2qa/tpv' }])
  borrarPuesto.mockRejectedValue(Object.assign(new Error('último'), { status: 409, codigo: 'ultimo_puesto' }))
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const tpv2 = await screen.findByRole('listitem', { name: 'TPV 2' })
  await userEvent.click(within(tpv2).getByRole('button', { name: 'Quitar TPV 2' }))
  await userEvent.click(within(tpv2).getByRole('button', { name: 'Sí, quitar' }))
  expect(borrarPuesto).toHaveBeenCalledExactlyOnceWith(4)
  expect(await within(tpv2).findByRole('alert')).toHaveTextContent('Es el último puesto de su tipo: el restaurante necesita al menos un TPV y una cocina.')
})

test('el menú lateral va por grupos (General, Gestión, Operaciones, Administración); las pestañas son Carta y QR', async () => {
  salir.mockResolvedValue({ ok: true })
  abrirEditor(null)
  const menu = await screen.findByRole('navigation', { name: 'Menú del dueño' })
  expect(menu).toHaveTextContent(/General.*Gestión.*Operaciones.*Administración/)
  const enlaces = within(menu).getAllByRole('link')
  expect(enlaces.map((a) => a.textContent.replace(' (se abre en otra pestaña)', ''))).toEqual(
    ['Panel', 'Carta', 'Mesas y QR', 'Abrir TPV', 'Abrir cocina', 'Ajustes'],
  )
  expect(within(menu).getByRole('link', { name: /Abrir TPV/ })).toHaveAttribute('href', '/r/k3m9x2qa/tpv')
  expect(within(menu).getByRole('link', { name: /Abrir cocina/ })).toHaveAttribute('href', '/r/k3m9x2qa/cocina')
  expect(within(menu).getByRole('link', { name: 'Carta' })).toHaveAttribute('aria-current', 'page')
  // Abajo, el restaurante y el email con sus iniciales, y cerrar sesión.
  expect(screen.getByText('ana@ejemplo.test')).toBeInTheDocument()
  expect(screen.getByText('CA')).toBeInTheDocument()

  // Sin pestaña Sala: se ha ido al TPV. Por defecto, Carta.
  expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Carta', 'QR'])
  expect(screen.getByRole('tab', { name: 'Carta' })).toHaveAttribute('aria-selected', 'true')
  expect(await screen.findByRole('region', { name: 'Arroces' })).toBeVisible()

  await userEvent.click(screen.getByRole('tab', { name: 'QR' }))
  expect(screen.getByRole('tab', { name: 'QR' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getAllByRole('link', { name: /^Abrir la mesa/ }).map((a) => a.getAttribute('href')))
    .toEqual(['/r/k3m9x2qa/mesa/1', '/r/k3m9x2qa/mesa/2', '/r/k3m9x2qa/mesa/3'])
  expect(screen.queryByRole('heading', { name: 'Cuentas abiertas' })).not.toBeInTheDocument()
})

test('el enlace antiguo ?ver=mesas abre la pestaña QR', async () => {
  abrirEditor('mesas')
  expect(await screen.findByRole('tab', { name: 'QR' })).toHaveAttribute('aria-selected', 'true')
})

test('QR: al subir las mesas avisa de imprimir las nuevas y, con zonas, de asignarlas; si baja o no cambia, solo «Guardado.»', async () => {
  const conZonas = { ...CUENTA, restaurante: { ...CUENTA.restaurante, zonas: [{ nombre: 'Sala', desde: 1, hasta: 3 }] } }
  guardarRestaurante.mockResolvedValue(conZonas)
  leerCuenta.mockResolvedValue(conZonas)
  abrirEditor('qr')
  const campoMesas = await screen.findByLabelText('Número de mesas')
  const guardar = async (n) => {
    await userEvent.clear(campoMesas)
    await userEvent.type(campoMesas, String(n))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  }

  await guardar(5)
  expect(await screen.findByRole('status')).toHaveTextContent('Guardado. Ya hay 5 mesas. Imprime el QR de las mesas 4 y 5 y asígnalas a una zona en Ajustes.')
  await guardar(2)
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Guardado\.$/))
  await guardar(3)
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Guardado\.$/))
})

test('QR: sin zonas guardadas, subir una sola mesa avisa solo de imprimir su QR', async () => {
  guardarRestaurante.mockResolvedValue(CUENTA)
  abrirEditor('qr')
  const campoMesas = await screen.findByLabelText('Número de mesas')
  await userEvent.clear(campoMesas)
  await userEvent.type(campoMesas, '4')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByRole('status')).toHaveTextContent(/^Guardado\. Ya hay 4 mesas\. Imprime el QR de la mesa 4\.$/)
})

test('el enlace antiguo ?ver=sala abre Carta (la sala está en el TPV)', async () => {
  abrirEditor('sala')
  expect(await screen.findByRole('tab', { name: 'Carta' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.queryByRole('tab', { name: 'Sala' })).not.toBeInTheDocument()
})

test('Carta: «Agotado / Disponible» con un toque en cada plato', async () => {
  leerCartaDueno.mockResolvedValue(CARTA_CON_PLATOS)
  marcarAgotado.mockImplementation(async (id, agotado) => ({ ...CARTA_CON_PLATOS.platos.find((p) => p.id === id), agotado }))
  abrirEditor()
  const pollo = await screen.findByRole('button', { name: 'Agotado: Pollo asado con limón' })
  expect(pollo).toHaveAttribute('aria-pressed', 'false')
  expect(pollo).toHaveTextContent('Disponible')
  const tarta = screen.getByRole('button', { name: 'Agotado: Tarta del día' })
  expect(tarta).toHaveAttribute('aria-pressed', 'true')
  expect(tarta).toHaveTextContent('Agotado')
  expect(screen.getByText(/3 platos · 1 agotado/)).toBeVisible()

  await userEvent.click(pollo)
  expect(marcarAgotado).toHaveBeenCalledExactlyOnceWith(12, true)
  await waitFor(() => expect(pollo).toHaveAttribute('aria-pressed', 'true'))
  expect(screen.getByText(/3 platos · 2 agotados/)).toBeVisible()

  await userEvent.click(tarta)
  expect(marcarAgotado).toHaveBeenLastCalledWith(14, false)
  await waitFor(() => expect(tarta).toHaveTextContent('Disponible'))
})

test('Carta: cada categoría elige si se prepara en cocina o en barra, también al crearla', async () => {
  renombrarCategoria.mockResolvedValue({ id: 7, nombre: 'Arroces', orden: 2, destino: 'barra' })
  crearCategoria.mockResolvedValue({ id: 8, nombre: 'Bebidas', orden: 3, destino: 'barra' })
  abrirEditor()
  await userEvent.selectOptions(await screen.findByLabelText('Arroces: se prepara en'), 'Barra')
  expect(renombrarCategoria).toHaveBeenCalledExactlyOnceWith(7, 'Arroces', 'barra')

  await userEvent.click(within(screen.getByRole('region', { name: 'Entrantes' })).getByRole('button', { name: 'Cambiar nombre' }))
  await userEvent.clear(screen.getByLabelText('Nombre de la categoría'))
  await userEvent.type(screen.getByLabelText('Nombre de la categoría'), 'Para picar')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(renombrarCategoria).toHaveBeenLastCalledWith(6, 'Para picar', 'cocina')

  await userEvent.type(screen.getByLabelText('Nueva categoría'), 'Bebidas')
  await userEvent.selectOptions(screen.getByLabelText('Nueva categoría: se prepara en'), 'Barra')
  await userEvent.click(screen.getByRole('button', { name: 'Añadir categoría' }))
  expect(crearCategoria).toHaveBeenCalledExactlyOnceWith('Bebidas', 'barra')
})

test('Carta: menú del día con precio, qué incluye y sus platos; activo exige primero y segundo', async () => {
  leerCartaDueno.mockResolvedValue(CARTA_CON_PLATOS)
  guardarMenuDia.mockImplementation(async (menu) => menu)
  abrirEditor()
  const menu = await screen.findByRole('form', { name: 'Menú del día' })
  expect(within(menu).getByText('No sale en la carta')).toBeVisible()

  await userEvent.click(within(menu).getByLabelText('Ofrecer el menú del día en la carta'))
  await userEvent.click(within(menu).getByRole('button', { name: 'Guardar el menú' }))
  expect(within(menu).getByRole('alert')).toHaveTextContent('al menos un primero y un segundo')
  expect(guardarMenuDia).not.toHaveBeenCalled()

  await userEvent.click(within(menu).getByText(/^Elegir los platos del menú/))
  await userEvent.selectOptions(within(menu).getByLabelText('Arroz meloso de setas: en el menú como'), 'Primero')
  await userEvent.selectOptions(within(menu).getByLabelText('Pollo asado con limón: en el menú como'), 'Segundo')
  await userEvent.selectOptions(within(menu).getByLabelText('Tarta del día: en el menú como'), 'Postre')
  await userEvent.clear(within(menu).getByLabelText('Precio del menú (€)'))
  await userEvent.type(within(menu).getByLabelText('Precio del menú (€)'), '14,00')
  await userEvent.type(within(menu).getByLabelText('Qué incluye'), 'Pan y bebida')
  await userEvent.click(within(menu).getByRole('button', { name: 'Guardar el menú' }))

  expect(guardarMenuDia).toHaveBeenCalledExactlyOnceWith({
    activo: true, precio_centimos: 1400, descripcion: 'Pan y bebida', primeros: [7], segundos: [12], postres: [14],
  })
  expect(await within(menu).findByText(/Ya sale arriba de la carta/)).toBeVisible()
  expect(within(menu).getByText(/^En la carta · 14,00/)).toBeVisible()
})

test('Ajustes: subir y quitar el logo del lugar', async () => {
  subirLogo.mockResolvedValue({ ...CUENTA, restaurante: { ...CUENTA.restaurante, logo: '/api/r/k3m9x2qa/logo?v=2' } })
  quitarLogo.mockResolvedValue({ ...CUENTA, restaurante: { ...CUENTA.restaurante, logo: null } })
  const { container } = render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const region = await screen.findByRole('region', { name: 'Logo del lugar' })
  const input = container.querySelector('#logo-restaurante')
  await userEvent.upload(input, new File(['foto'], 'logo.png', { type: 'image/png' }))
  await waitFor(() => expect(subirLogo).toHaveBeenCalledExactlyOnceWith('data:image/jpeg;base64,AAAA'))
  expect(screen.getByRole('button', { name: 'Quitar logo' })).toBeVisible()
  expect(region.querySelector('img[src="/api/r/k3m9x2qa/logo?v=2"]')).not.toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Quitar logo' }))
  await waitFor(() => expect(quitarLogo).toHaveBeenCalledOnce())
  expect(await screen.findByText('Elegir logo')).toBeVisible()
  expect(region.querySelector('img')).toBeNull()
})

test('Menú del dueño: enseña el logo del restaurante y, sin logo, el icono genérico', () => {
  const con = { ...CUENTA, restaurante: { ...CUENTA.restaurante, logo: '/api/r/k3m9x2qa/logo?v=2' } }
  const { container, rerender } = render(<MemoryRouter><MenuDueno cuenta={con} /></MemoryRouter>)
  expect(container.querySelector('aside img[src="/api/r/k3m9x2qa/logo?v=2"]')).not.toBeNull()
  rerender(<MemoryRouter><MenuDueno cuenta={{ ...con, restaurante: { ...con.restaurante, logo: null } }} /></MemoryRouter>)
  expect(container.querySelector('aside img')).toBeNull()
})

test('Ajustes: color de la carta, lema con vista previa', async () => {
  guardarRestaurante.mockResolvedValue(CUENTA)
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const colores = await screen.findByRole('group', { name: 'Color de la carta' })
  expect(within(colores).getAllByRole('radio')).toHaveLength(6)
  expect(within(colores).getByRole('radio', { name: 'Azul' })).toBeChecked()
  await userEvent.click(within(colores).getByRole('radio', { name: 'Granate' }))
  expect(within(colores).getByRole('radio', { name: 'Granate' })).toBeChecked()

  await userEvent.type(screen.getByLabelText('Lema'), 'Cocina de mercado')
  expect(screen.getByText('Así empieza tu carta').closest('figure')).toHaveTextContent('Casa AnaCocina de mercado')
  await userEvent.click(within(screen.getByRole('form', { name: 'Tu restaurante' })).getByRole('button', { name: 'Guardar' }))
  expect(guardarRestaurante).toHaveBeenCalledExactlyOnceWith({ nombre: 'Casa Ana', mesas: 3, color: 'granate', lema: 'Cocina de mercado' })
})

test('Ajustes (etapa 10): interruptor «Abrir la mesa al escanear el QR», con su explicación; guarda sin tocar el resto', async () => {
  leerCuenta.mockResolvedValue({ ...CUENTA, restaurante: { ...CUENTA.restaurante, color: 'verde', lema: 'Tapas', auto_abrir: false } })
  guardarRestaurante.mockResolvedValue(CUENTA)
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const interruptor = await screen.findByRole('switch', { name: 'Abrir la mesa al escanear el QR' })
  expect(interruptor).not.toBeChecked()
  expect(interruptor).toHaveAccessibleDescription(/más cómodo.*más control.*desde el TPV/s)
  expect(document.body.textContent).not.toMatch(/(?<!\p{L})(?:segur[oa]s?|apt[oa]s?)(?!\p{L})/iu)

  await userEvent.click(interruptor)
  expect(guardarRestaurante).toHaveBeenCalledExactlyOnceWith({ nombre: 'Casa Ana', mesas: 3, color: 'verde', lema: 'Tapas', auto_abrir: true })
  expect(interruptor).toBeChecked()
  expect(await screen.findByText(/la mesa se abre sola/)).toBeVisible()

  // Si no se puede guardar, vuelve como estaba y lo dice.
  guardarRestaurante.mockRejectedValue(Object.assign(new Error('Sin conexión'), { status: 500 }))
  await userEvent.click(interruptor)
  expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido guardar')
  expect(interruptor).toBeChecked()
})

test('Ajustes: zonas de la sala, sin solaparse', async () => {
  guardarZonas.mockResolvedValue(CUENTA)
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  const zonas = await screen.findByRole('form', { name: 'Zonas de la sala' })
  expect(within(zonas).getByLabelText('Nombre de la zona 1')).toHaveValue('Sala')

  await userEvent.click(within(zonas).getByRole('button', { name: 'Añadir zona' }))
  await userEvent.type(within(zonas).getByLabelText('Nombre de la zona 2'), 'Terraza')
  await userEvent.click(within(zonas).getByRole('button', { name: 'Guardar las zonas' }))
  expect(within(zonas).getByRole('alert')).toHaveTextContent('«Sala» y «Terraza» comparten mesas.')
  expect(guardarZonas).not.toHaveBeenCalled()

  await userEvent.clear(within(zonas).getByLabelText('Hasta la mesa (zona 1)'))
  await userEvent.type(within(zonas).getByLabelText('Hasta la mesa (zona 1)'), '2')
  await userEvent.clear(within(zonas).getByLabelText('Desde la mesa (zona 2)'))
  await userEvent.type(within(zonas).getByLabelText('Desde la mesa (zona 2)'), '3')
  await userEvent.click(within(zonas).getByRole('button', { name: 'Guardar las zonas' }))
  expect(guardarZonas).toHaveBeenCalledExactlyOnceWith([{ nombre: 'Sala', desde: 1, hasta: 2 }, { nombre: 'Terraza', desde: 3, hasta: 3 }])
})

test('/r/:rid/mesa/:n usa ese restaurante y las categorías de su carta', async () => {
  leerCarta.mockResolvedValue(CARTA)
  render(<MemoryRouter initialEntries={['/r/k3m9x2qa/mesa/2']}><Routes><Route path="/r/:rid/mesa/:n" element={<Mesa />} /></Routes></MemoryRouter>)
  expect(await screen.findByRole('heading', { name: 'Postres' })).toBeVisible()
  expect(fijarRestaurante).toHaveBeenCalledWith('k3m9x2qa')
  expect(screen.getByRole('link', { name: 'Principales' })).toHaveAttribute('href', '#categoria-2')
})

test('el enlace de cocina solo pide el código de cocina, sin usuario ni la cuenta del dueño', async () => {
  hayClave.mockReturnValue(false)
  leerPuesto.mockResolvedValue({ id: 2, tipo: 'cocina', nombre: 'Cocina' })
  leerCarta.mockResolvedValue({ ...CARTA, restaurante: 'Casa Ana' })
  leerCocina.mockResolvedValue({ pedidos: [] })
  render(<MemoryRouter initialEntries={['/r/k3m9x2qa/cocina']}><Routes><Route path="/r/:rid/cocina" element={<Cocina />} /></Routes></MemoryRouter>)
  expect(hayClave).toHaveBeenCalledWith('cocina')
  expect(screen.getByRole('heading', { name: 'Acceso de cocina' })).toBeVisible()
  expect(screen.queryByLabelText('Usuario')).not.toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Código'), 'cocina1234')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(guardarClave).toHaveBeenCalledExactlyOnceWith('cocina1234', 'cocina')
  expect(leerPuesto).toHaveBeenCalledExactlyOnceWith('cocina')
  expect(await screen.findByText(/Sin comandas/)).toBeVisible()
  expect(leerCuenta).not.toHaveBeenCalled()
})

test('Ajustes: «Restablecer datos» solo aparece si la cuenta lo permite, pide confirmación y recarga', async () => {
  // Sin demo_reinicio no se enseña.
  const { unmount } = render(<MemoryRouter><Ajustes /></MemoryRouter>)
  await screen.findByRole('heading', { name: 'Ajustes' })
  expect(screen.queryByRole('heading', { name: 'Restablecer datos' })).not.toBeInTheDocument()
  unmount()

  // Con demo_reinicio, primero pide confirmación y se puede cancelar.
  leerCuenta.mockResolvedValue({ ...CUENTA, demo_reinicio: true })
  reiniciarDemo.mockResolvedValue({ ok: true })
  render(<MemoryRouter><Ajustes /></MemoryRouter>)
  expect(await screen.findByRole('heading', { name: 'Restablecer datos' })).toBeVisible()
  expect(screen.queryByText(/demo/i)).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Restablecer datos' }))
  expect(screen.getByText(/Se borran los pedidos, cobros y llamadas/)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('button', { name: 'Sí, restablecer los datos' })).not.toBeInTheDocument()
  expect(reiniciarDemo).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: 'Restablecer datos' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sí, restablecer los datos' }))
  expect(reiniciarDemo).toHaveBeenCalledExactlyOnceWith()
  expect(await screen.findByRole('status')).toHaveTextContent('Datos restablecidos')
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

test('F38: al escribir el nombre de un plato nuevo propone ingredientes marcados «Sugerido» y la ficha queda sin revisar', async () => {
  sugerirPlato.mockResolvedValue({
    modo: 'recetario', plato_detectado: 'Croquetas', descripcion: 'Croquetas caseras de bechamel rebozadas.',
    ingredientes: [{ nombre: 'bechamel', alergenos: ['gluten', 'leche'] }, { nombre: 'huevo', alergenos: ['huevos'] }],
    trazas: [],
  })
  guardarPlato.mockResolvedValue({ id: 99 })
  render(<MemoryRouter initialEntries={['/dueno/carta?ver=carta']}><EditorCarta /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: 'Nuevo plato' }))
  await userEvent.type(screen.getByLabelText('Nombre'), 'Croquetas de jamón')
  await userEvent.click(screen.getByLabelText('Precio (€)')) // al salir del nombre se propone solo

  expect(await screen.findByText('Propuesta del recetario para «Croquetas».', { exact: false })).toBeVisible()
  expect(sugerirPlato).toHaveBeenCalledExactlyOnceWith({ nombre: 'Croquetas de jamón', imagen: undefined })
  const ingredientes = screen.getByRole('region', { name: 'Ingredientes' })
  expect(within(ingredientes).getAllByText('Sugerido')).toHaveLength(2)
  expect(within(ingredientes).getByDisplayValue('bechamel')).toBeVisible()
  expect(screen.getByLabelText('Descripción')).toHaveValue('Croquetas caseras de bechamel rebozadas.')
  expect(screen.getByLabelText(/Ficha revisada/)).not.toBeChecked()

  // El dueño cambia lo propuesto y añade lo que falta.
  await userEvent.clear(within(ingredientes).getByDisplayValue('bechamel'))
  await userEvent.type(within(ingredientes).getByLabelText(/Ingrediente 1/), 'bechamel de la casa')
  expect(within(ingredientes).getAllByText('Sugerido')).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: 'Añadir ingrediente' }))
  await userEvent.type(within(ingredientes).getByLabelText(/Ingrediente 3/), 'jamón ibérico')
  await userEvent.type(screen.getByLabelText('Precio (€)'), '9,50')
  await userEvent.click(screen.getByRole('button', { name: 'Crear plato' }))
  expect(guardarPlato).toHaveBeenCalledWith(expect.objectContaining({
    ingredientes: [
      { nombre: 'bechamel de la casa', alergenos: ['gluten', 'leche'] },
      { nombre: 'huevo', alergenos: ['huevos'] },
      { nombre: 'jamón ibérico', alergenos: [] },
    ],
    ficha_revisada: false,
  }), null)
})
