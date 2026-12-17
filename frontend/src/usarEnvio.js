import { useState } from 'react'
import { mensajeDe } from './formato.js'

// Formulario con su propio estado de envío, error y mensaje de guardado.
export function useEnvio() {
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
