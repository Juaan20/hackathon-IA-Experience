// F28: pitido con Web Audio, sin ficheros. El navegador solo deja sonar después de un toque,
// así que `prepararSonido` se llama también al pulsar «Sonido».
let contexto = null

export function prepararSonido() {
  const Contexto = window.AudioContext ?? window.webkitAudioContext
  if (!Contexto) return null
  contexto ??= new Contexto()
  if (contexto.state === 'suspended') contexto.resume().catch(() => {})
  return contexto
}

// Dos notas cortas, como un timbre de mostrador.
export function pitar() {
  const ctx = prepararSonido()
  if (!ctx) return
  const inicio = ctx.currentTime
  ;[[0, 880], [0.18, 1175]].forEach(([retraso, frecuencia]) => {
    const oscilador = ctx.createOscillator()
    const volumen = ctx.createGain()
    oscilador.type = 'sine'
    oscilador.frequency.value = frecuencia
    volumen.gain.setValueAtTime(0.0001, inicio + retraso)
    volumen.gain.exponentialRampToValueAtTime(0.3, inicio + retraso + 0.02)
    volumen.gain.exponentialRampToValueAtTime(0.0001, inicio + retraso + 0.16)
    oscilador.connect(volumen).connect(ctx.destination)
    oscilador.start(inicio + retraso)
    oscilador.stop(inicio + retraso + 0.18)
  })
}

const CLAVE_SONIDO = 'comanda:sonido'
export const leerSonido = () => {
  try {
    return localStorage.getItem(CLAVE_SONIDO) !== 'no'
  } catch {
    return true
  }
}
export const guardarSonido = (activo) => {
  try {
    localStorage.setItem(CLAVE_SONIDO, activo ? 'si' : 'no')
  } catch {
    // Sin almacenamiento (modo privado): se recuerda solo mientras la página esté abierta.
  }
}
