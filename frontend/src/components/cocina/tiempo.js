import { useEffect, useState } from 'react'

// F28: minutos de espera de una comanda. Normal hasta 9, ámbar de 10 a 19 y rojo desde 20.
// Lo usan cocina, la pestaña Barra del TPV y el panel «Ahora mismo».
export const minutosDesde = (iso, ahora) => Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 60_000))
export const nivelEspera = (minutos) => (minutos >= 20 ? 'rojo' : minutos >= 10 ? 'ambar' : 'normal')

// Hora actual que se refresca sola, para que los cronómetros avancen aunque no cambien los datos.
export function useAhora(ms = 15_000) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const temporizador = setInterval(() => setAhora(Date.now()), ms)
    return () => clearInterval(temporizador)
  }, [ms])
  return ahora
}
