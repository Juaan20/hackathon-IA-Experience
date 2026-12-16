import { useEffect, useEffectEvent, useRef, useState } from 'react'

// Repite `leer(datosActuales)` cada `ms`, contados desde que acaba la lectura anterior.
// `escribir` guarda la respuesta de un botón y descarta la consulta que estuviera en marcha, que ya es más vieja.
export function useConsulta(leer, ms) {
  const [datos, setDatos] = useState(null)
  const [sinConexion, setSinConexion] = useState(false)
  const version = useRef(0)
  const leerAhora = useEffectEvent(() => leer(datos))

  useEffect(() => {
    let montado = true
    let temporizador
    async function consultar() {
      const alEmpezar = version.current
      try {
        const nuevos = await leerAhora()
        if (!montado) return
        if (alEmpezar === version.current) setDatos(nuevos)
        setSinConexion(false)
      } catch {
        if (!montado) return
        setSinConexion(true)
      }
      temporizador = setTimeout(consultar, ms)
    }
    consultar()
    return () => {
      montado = false
      clearTimeout(temporizador)
    }
  }, [ms])

  function escribir(cambio) {
    version.current++
    setDatos(cambio)
  }

  return { datos, sinConexion, escribir }
}
