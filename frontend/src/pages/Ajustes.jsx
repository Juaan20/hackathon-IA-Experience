import { useState } from 'react'
import { Link } from 'react-router'
import { guardarClaveCocina, guardarRestaurante } from '../api.js'
import AvisoApp from '../components/AvisoApp.jsx'
import CodigosQr from '../components/CodigosQr.jsx'
import MenuDueno from '../components/dueno/MenuDueno.jsx'
import PuertaDueno from '../components/dueno/PuertaDueno.jsx'
import { botonPrincipal, botonSecundario, campo } from '../estilos.js'
import { mensajeDe } from '../formato.js'

// /dueno/ajustes (etapa 5): nombre y mesas, cuenta de cocina con su enlace y QR para imprimir.
export default function Ajustes() {
  return (
    <PuertaDueno>
      {(cuenta, recargar) => (
        <>
          <MenuDueno cuenta={cuenta} />
          <Contenido cuenta={cuenta} recargar={recargar} />
        </>
      )}
    </PuertaDueno>
  )
}

// Formulario con su propio estado de envío, error y mensaje de guardado.
function useEnvio() {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const [hecho, setHecho] = useState(null)
  async function enviar(accion, textoHecho) {
    setOcupado(true)
    setError(null)
    setHecho(null)
    try {
      await accion()
      setHecho(textoHecho)
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido guardar. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }
  return { ocupado, error, hecho, enviar }
}

function Contenido({ cuenta, recargar }) {
  const { id, nombre, mesas, clave_cocina_creada, cocina_usuario } = cuenta.restaurante
  const enlaceCocina = `${window.location.origin}/r/${id}/cocina`
  const [copiado, setCopiado] = useState(false)
  const datos = useEnvio()
  const clave = useEnvio()

  function guardarDatos(evento) {
    evento.preventDefault()
    const f = new FormData(evento.currentTarget)
    datos.enviar(async () => {
      await guardarRestaurante({ nombre: f.get('nombre'), mesas: Number(f.get('mesas')) })
      await recargar()
    }, 'Guardado.')
  }

  function guardarClave(evento) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const f = new FormData(formulario)
    clave.enviar(async () => {
      await guardarClaveCocina({ usuario: f.get('usuario'), clave: f.get('clave') })
      formulario.querySelector('[name=clave]').value = ''
      await recargar()
    }, 'Cuenta de cocina guardada. Pasa el enlace, el usuario y la contraseña a tu equipo.')
  }

  async function copiar() {
    await navigator.clipboard.writeText(enlaceCocina)
    setCopiado(true)
  }

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4">
      <title>{`Mesas y cocina - ${nombre}`}</title>
      <div className="grid gap-4 md:grid-cols-2 print:hidden">
        <form onSubmit={guardarDatos} className="space-y-3 rounded-lg bg-papel p-4">
          <h1 className="titular text-titulo">Tu restaurante</h1>
          <label className="block">
            <span className="font-semibold">Nombre</span>
            <input name="nombre" defaultValue={nombre} required maxLength={60} className={`mt-1 ${campo}`} />
          </label>
          <label className="block">
            <span className="font-semibold">Número de mesas</span>
            <input name="mesas" type="number" min={1} max={100} defaultValue={mesas} required inputMode="numeric" className={`mt-1 ${campo}`} />
          </label>
          {datos.error && <AvisoApp>{datos.error}</AvisoApp>}
          {datos.hecho && <p role="status" className="font-semibold text-exito">{datos.hecho}</p>}
          <button disabled={datos.ocupado} className={botonPrincipal}>Guardar</button>
        </form>

        <form onSubmit={guardarClave} className="space-y-3 rounded-lg bg-papel p-4">
          <h2 className="titular text-titulo">Cuenta de cocina</h2>
          <p className="text-tinta-suave">
            {clave_cocina_creada
              ? 'Tu cocina entra con este usuario. Si cambias la contraseña, la anterior deja de valer.'
              : 'Crea un usuario y una contraseña para tu cocina. Con ellos y el enlace, entran sin tu cuenta.'}
          </p>
          <label className="block">
            <span className="font-semibold">Usuario de cocina</span>
            <input name="usuario" defaultValue={cocina_usuario ?? ''} minLength={3} maxLength={40} required autoComplete="off" autoCapitalize="none" className={`mt-1 ${campo}`} />
          </label>
          <label className="block">
            <span className="font-semibold">{clave_cocina_creada ? 'Nueva contraseña de cocina' : 'Contraseña de cocina'}</span>
            <input name="clave" type="password" minLength={4} maxLength={100} required autoComplete="new-password" className={`mt-1 ${campo}`} />
          </label>
          <p className="text-sm text-tinta-suave">Mínimo 4 caracteres. No uses la contraseña de tu cuenta.</p>
          {clave.error && <AvisoApp>{clave.error}</AvisoApp>}
          {clave.hecho && <p role="status" className="font-semibold text-exito">{clave.hecho}</p>}
          <button disabled={clave.ocupado} className={botonPrincipal}>Guardar cuenta de cocina</button>
          {clave_cocina_creada && (
            <div className="space-y-2 border-t-2 border-linea pt-3">
              <p className="font-semibold">Enlace de cocina</p>
              <p className="break-all rounded-lg bg-boli-claro px-3 py-2 font-mono text-sm" aria-label="Enlace de cocina">{enlaceCocina}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copiar} className={`${botonSecundario} w-auto!`}>{copiado ? 'Enlace copiado' : 'Copiar enlace'}</button>
                <Link to={`/r/${id}/cocina`} className={`${botonSecundario} inline-flex w-auto! items-center`}>Abrir la cocina</Link>
              </div>
            </div>
          )}
        </form>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="titular text-titulo">QR de las mesas</h2>
          <p className="text-tinta-suave">Cada QR abre la carta de su mesa y no cambia aunque edites la carta o el nombre.</p>
        </div>
        <button type="button" onClick={() => window.print()} className={`${botonPrincipal} w-auto!`}>Imprimir los QR</button>
      </div>
      <CodigosQr mesas={mesas} rid={id} />
    </main>
  )
}
