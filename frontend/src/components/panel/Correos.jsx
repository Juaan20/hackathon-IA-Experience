import { useState } from 'react'
import { enviarCorreo, redactarCorreo } from '../../api.js'
import { botonPrincipal, botonSecundario, campo, etiquetaCambio } from '../../estilos.js'
import { mensajeDe } from '../../formato.js'
import AvatarJefe from '../AvatarJefe.jsx'
import AvisoApp from '../AvisoApp.jsx'

const EJEMPLO = 'Pedir al proveedor 10 kilos de tomates y 5 de cebollas para el viernes'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// F23: la IA redacta, el dueño edita y elige: enviarlo desde aquí (si hay proveedor configurado) o abrir su correo.
export default function Correos({ puedeEnviar = false }) {
  const [borrador, setBorrador] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(null)
  const [errorEnvio, setErrorEnvio] = useState(null)

  async function redactar(evento) {
    evento.preventDefault()
    const { objetivo, destinatario } = Object.fromEntries(new FormData(evento.currentTarget))
    setOcupado(true)
    setError(null)
    setConfirmando(false)
    setEnviado(null)
    setErrorEnvio(null)
    try {
      setBorrador(await redactarCorreo({ objetivo, destinatario }))
    } catch (fallo) {
      setError(mensajeDe(fallo, 'No se ha podido redactar el correo. Inténtalo de nuevo.'))
    } finally {
      setOcupado(false)
    }
  }

  const cambiar = (campoBorrador) => (e) => {
    setBorrador({ ...borrador, [campoBorrador]: e.target.value })
    setConfirmando(false)
    setEnviado(null)
    setErrorEnvio(null)
  }

  function pedirConfirmacion() {
    setErrorEnvio(null)
    if (!EMAIL.test(borrador.destinatario.trim())) {
      setErrorEnvio('Escribe el email del destinatario para poder enviarlo.')
      return
    }
    setConfirmando(true)
  }

  async function enviar() {
    setEnviando(true)
    setErrorEnvio(null)
    try {
      await enviarCorreo({
        destinatario: borrador.destinatario.trim(),
        asunto: borrador.asunto,
        cuerpo: borrador.cuerpo,
      })
      setEnviado(`Correo enviado a ${borrador.destinatario.trim()}.`)
      setConfirmando(false)
    } catch (fallo) {
      setErrorEnvio(mensajeDe(fallo, 'No se ha podido enviar el correo. Inténtalo de nuevo.'))
    } finally {
      setEnviando(false)
    }
  }

  const enlace = borrador
    && `mailto:${encodeURIComponent(borrador.destinatario)}?subject=${encodeURIComponent(borrador.asunto)}&body=${encodeURIComponent(borrador.cuerpo)}`
  const enlaceGmail = borrador
    && `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(borrador.destinatario)}&su=${encodeURIComponent(borrador.asunto)}&body=${encodeURIComponent(borrador.cuerpo)}`

  return (
    <section aria-labelledby="titulo-correos" className="rounded-lg bg-papel p-4 sm:p-6">
      <h2 id="titulo-correos" className="titular flex items-center gap-3 text-titulo">
        <AvatarJefe className="size-14" />
        Redactar un correo
      </h2>
      <p className="text-tinta-suave">
        {puedeEnviar
          ? 'Dile qué quieres contar y a quién. Lo revisas y lo envías desde aquí o desde tu correo.'
          : 'Dile qué quieres contar y a quién. Lo revisas y lo envías tú desde tu correo.'}
      </p>
      <form onSubmit={redactar} className="mt-3 space-y-3">
        <label className="block">
          <span className="font-semibold">Qué quieres decir</span>
          <textarea name="objetivo" required minLength={3} maxLength={500} rows={3} placeholder={EJEMPLO} className={`mt-1 py-2 ${campo}`} />
        </label>
        <label className="block">
          <span className="font-semibold">Para (opcional)</span>
          <input name="destinatario" type="email" maxLength={120} autoComplete="off" className={`mt-1 ${campo}`} />
        </label>
        {error && <AvisoApp>{error}</AvisoApp>}
        <button disabled={ocupado} className={botonPrincipal}>{ocupado ? 'Redactando…' : 'Redactar'}</button>
      </form>

      {borrador && (
        <div className="mt-5 space-y-3 border-t-2 border-linea pt-4">
          {borrador.modo === 'plantilla' && <p className={etiquetaCambio}>Sin IA: borrador básico</p>}
          <label className="block">
            <span className="font-semibold">Para</span>
            <input type="email" value={borrador.destinatario} onChange={cambiar('destinatario')} className={`mt-1 ${campo}`} />
          </label>
          <label className="block">
            <span className="font-semibold">Asunto</span>
            <input value={borrador.asunto} onChange={cambiar('asunto')} maxLength={120} className={`mt-1 ${campo}`} />
          </label>
          <label className="block">
            <span className="font-semibold">Mensaje</span>
            <textarea value={borrador.cuerpo} onChange={cambiar('cuerpo')} rows={10} className={`mt-1 py-2 ${campo}`} />
          </label>
          <div className="flex flex-wrap gap-3">
            <a href={enlaceGmail} target="_blank" rel="noopener noreferrer" className={`${botonSecundario} inline-flex items-center justify-center`}>Abrir en Gmail</a>
            <a href={enlace} className={`${botonSecundario} inline-flex items-center justify-center`}>Abrir en mi correo</a>
          </div>
          {puedeEnviar && (
            <div className="space-y-3 border-t border-linea pt-3">
              {enviado && <p role="status" className="font-semibold text-exito">{enviado}</p>}
              {!enviado && !confirmando && (
                <button type="button" onClick={pedirConfirmacion} className={`${botonPrincipal} sm:w-auto!`}>
                  Enviar ahora
                </button>
              )}
              {confirmando && (
                <div className="space-y-3 rounded-lg border-2 border-revisar-borde bg-revisar p-3">
                  <p className="font-semibold">
                    Se enviará ahora mismo a {borrador.destinatario.trim()}: «{borrador.asunto}». No se puede deshacer.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={enviando} onClick={enviar} className={`${botonPrincipal} sm:w-auto!`}>
                      {enviando ? 'Enviando…' : 'Sí, enviar'}
                    </button>
                    <button type="button" disabled={enviando} onClick={() => setConfirmando(false)} className={`${botonSecundario} w-auto!`}>
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
              {errorEnvio && <AvisoApp>{errorEnvio}</AvisoApp>}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
