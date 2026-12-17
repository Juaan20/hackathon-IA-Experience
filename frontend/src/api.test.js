// Contrato front → back: cabeceras, rutas, errores y qué pasa cuando la clave o la sesión dejan de valer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cambiarEstado, cobrarTpv, confirmarPedido, crearPedido, fijarRestaurante, fijarSesionMesa, fijarTokenMesa, guardarClave,
  hayClave, leerCarta, leerCocina, leerCuenta, sugerirPlato, unirseMesa,
} from './api.js'

const json = (datos, status = 200) => new Response(JSON.stringify(datos), { status })
let fetchSimulado
const llamada = (n = 0) => {
  const [url, opciones] = fetchSimulado.mock.calls[n]
  return { url, metodo: opciones.method, cabeceras: opciones.headers, cuerpo: opciones.body && JSON.parse(opciones.body), opciones }
}

beforeEach(() => {
  fetchSimulado = vi.fn(async () => json({ ok: true }))
  vi.stubGlobal('fetch', fetchSimulado)
  sessionStorage.clear()
  fijarRestaurante(null)
  fijarTokenMesa(null)
  fijarSesionMesa(null)
})
afterEach(() => vi.unstubAllGlobals())

describe('rutas', () => {
  it('sin restaurante usa /api/...; con restaurante, /api/r/:rid/...', async () => {
    await leerCarta()
    expect(llamada(0).url).toBe('/api/carta')
    fijarRestaurante('lacomanda')
    await leerCarta()
    expect(llamada(1).url).toBe('/api/r/lacomanda/carta')
  })

  it('un id raro de la URL se codifica y no puede colar «../» hacia otra ruta de la API', async () => {
    fijarRestaurante('../dueno/cuentas')
    await leerCarta()
    expect(llamada().url).toBe('/api/r/..%2Fdueno%2Fcuentas/carta')
    expect(llamada().url).not.toContain('../')
  })
})

describe('cabeceras', () => {
  it('un GET no lleva Content-Type ni cuerpo; un POST sí', async () => {
    await leerCarta()
    expect(llamada(0).cabeceras['Content-Type']).toBeUndefined()
    expect(llamada(0).opciones.body).toBeUndefined()
    await confirmarPedido('abc', true)
    expect(llamada(1).cabeceras['Content-Type']).toBe('application/json')
    expect(llamada(1).cuerpo).toEqual({ acepta_avisos: true })
  })

  it('unirse a la mesa manda el token del QR en X-Mesa', async () => {
    fijarTokenMesa('token-del-qr')
    await unirseMesa(4)
    expect(llamada().cabeceras['X-Mesa']).toBe('token-del-qr')
    expect(llamada().url).toBe('/api/mesas/4/unirse')
  })

  it('pedir manda la sesión de la mesa en X-Sesion, y sin sesión no manda la cabecera', async () => {
    await crearPedido({ mesa: 4, alergenos_marcados: [], lineas: [] })
    expect(llamada(0).cabeceras['X-Sesion']).toBeUndefined()
    fijarSesionMesa('sesion-1')
    await crearPedido({ mesa: 4, alergenos_marcados: [], lineas: [] })
    expect(llamada(1).cabeceras['X-Sesion']).toBe('sesion-1')
  })

  it('cocina manda el código guardado en X-Clave, y el de cada restaurante va por separado', async () => {
    fijarRestaurante('uno')
    guardarClave('clave-uno')
    fijarRestaurante('dos')
    expect(hayClave()).toBe(false)
    guardarClave('clave-dos')
    await leerCocina()
    expect(llamada().cabeceras['X-Clave']).toBe('clave-dos')
    fijarRestaurante('uno')
    await leerCocina()
    expect(llamada(1).cabeceras['X-Clave']).toBe('clave-uno')
  })

  it('el TPV y la cocina no comparten código', async () => {
    guardarClave('codigo-cocina', 'cocina')
    guardarClave('codigo-tpv', 'tpv')
    await cobrarTpv(3, 'efectivo')
    expect(llamada().cabeceras['X-Clave']).toBe('codigo-tpv')
    expect(llamada().cuerpo).toEqual({ metodo: 'efectivo' })
  })

  it('la sugerencia con foto espera 25 s y el resto de llamadas 10 s', async () => {
    const espera = vi.spyOn(AbortSignal, 'timeout')
    await leerCarta()
    expect(espera).toHaveBeenLastCalledWith(10_000)
    await sugerirPlato({ nombre: 'Migas', imagen: null })
    expect(espera).toHaveBeenLastCalledWith(25_000)
  })
})

describe('errores', () => {
  it('un error de la API lanza con su estado y su código', async () => {
    fetchSimulado.mockResolvedValue(json({ error: 'Esa mesa no existe.', codigo: 'mesa_no_existe' }, 404))
    await expect(leerCarta()).rejects.toMatchObject({ status: 404, codigo: 'mesa_no_existe', message: 'Esa mesa no existe.' })
  })

  it('una respuesta 200 que no es JSON también es un error, no un dato vacío', async () => {
    fetchSimulado.mockResolvedValue(new Response('<html>502</html>', { status: 200 }))
    await expect(leerCarta()).rejects.toBeInstanceOf(Error)
  })

  it('un fallo de red se propaga sin código de API', async () => {
    fetchSimulado.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(leerCarta()).rejects.toMatchObject({ message: 'Failed to fetch' })
  })
})

describe('cuando el código o la sesión dejan de valer', () => {
  it('un 401 en cocina borra el código guardado y avisa a la puerta con el tipo de puesto', async () => {
    guardarClave('mala', 'cocina')
    const aviso = vi.fn()
    window.addEventListener('clave-incorrecta', aviso)
    fetchSimulado.mockResolvedValue(json({ error: 'No.', codigo: 'clave_incorrecta' }, 401))
    await expect(leerCocina()).rejects.toMatchObject({ status: 401 })
    expect(hayClave('cocina')).toBe(false)
    expect(aviso).toHaveBeenCalledTimes(1)
    expect(aviso.mock.calls[0][0].detail).toBe('cocina')
    window.removeEventListener('clave-incorrecta', aviso)
  })

  it('un 401 de una petición vieja no borra un código nuevo que se haya escrito mientras tanto', async () => {
    guardarClave('vieja', 'cocina')
    fetchSimulado.mockImplementation(async () => {
      guardarClave('nueva', 'cocina') // el usuario escribe otro código mientras la petición vuela
      return json({ codigo: 'clave_incorrecta', error: 'No.' }, 401)
    })
    await expect(cambiarEstado('abc', 'listo')).rejects.toMatchObject({ status: 401 })
    expect(hayClave('cocina')).toBe(true)
  })

  it('si el servidor dice que la mesa ya se cobró (403 sesion_no_valida), se olvida la sesión y se avisa', async () => {
    fijarSesionMesa('sesion-vieja')
    const aviso = vi.fn()
    window.addEventListener('sesion-mesa-cerrada', aviso)
    fetchSimulado.mockResolvedValueOnce(json({ error: 'Mesa cerrada.', codigo: 'sesion_no_valida' }, 403))
    await expect(crearPedido({ mesa: 4, alergenos_marcados: [], lineas: [] })).rejects.toMatchObject({ status: 403 })
    expect(aviso).toHaveBeenCalledTimes(1)
    await crearPedido({ mesa: 4, alergenos_marcados: [], lineas: [] })
    expect(llamada(1).cabeceras['X-Sesion']).toBeUndefined() // ya no reutiliza la sesión muerta
    window.removeEventListener('sesion-mesa-cerrada', aviso)
  })

  it('un 403 con otro motivo no tira la sesión de la mesa', async () => {
    fijarSesionMesa('sesion-buena')
    fetchSimulado.mockResolvedValueOnce(json({ error: 'Escanea el QR.', codigo: 'mesa_sin_permiso' }, 403))
    await expect(crearPedido({ mesa: 4, alergenos_marcados: [], lineas: [] })).rejects.toMatchObject({ status: 403 })
    await crearPedido({ mesa: 4, alergenos_marcados: [], lineas: [] })
    expect(llamada(1).cabeceras['X-Sesion']).toBe('sesion-buena')
  })
})

describe('sesión del dueño', () => {
  it('si la sesión ha caducado, la API lo dice y el front lanza «sesion-caducada» para volver al login', async () => {
    const aviso = vi.fn()
    window.addEventListener('sesion-caducada', aviso)
    fetchSimulado.mockResolvedValue(json({ error: 'Entra de nuevo.', codigo: 'sesion_no_valida' }, 401))
    await expect(leerCuenta()).rejects.toMatchObject({ codigo: 'sesion_no_valida' })
    expect(aviso).toHaveBeenCalledTimes(1)
    window.removeEventListener('sesion-caducada', aviso)
  })

  it('otro error del dueño no lo expulsa', async () => {
    const aviso = vi.fn()
    window.addEventListener('sesion-caducada', aviso)
    fetchSimulado.mockResolvedValue(json({ error: 'Fallo.', codigo: 'otro' }, 500))
    await expect(leerCuenta()).rejects.toMatchObject({ status: 500 })
    expect(aviso).not.toHaveBeenCalled()
    window.removeEventListener('sesion-caducada', aviso)
  })
})
