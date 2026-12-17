// Etapa 7 (F37): reduce una foto del móvil a 1024 px como máximo y la pasa a JPEG (data URL).
// Así viaja en unos 100-200 kB en vez de varios MB, y el servidor acepta hasta 1 MB.
const LADO = 1024

const cargar = (archivo) =>
  new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo)
    const imagen = new Image()
    imagen.onload = () => {
      URL.revokeObjectURL(url)
      resolver(imagen)
    }
    imagen.onerror = () => {
      URL.revokeObjectURL(url)
      rechazar(new Error('No se ha podido leer la foto. Prueba con otra.'))
    }
    imagen.src = url
  })

export async function reducirFoto(archivo, calidad = 0.82, lado = LADO) {
  if (!archivo?.type?.startsWith('image/')) throw new Error('Elige una foto (JPEG, PNG o WebP).')
  const imagen = await cargar(archivo)
  const escala = Math.min(1, lado / Math.max(imagen.naturalWidth, imagen.naturalHeight))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.naturalWidth * escala)
  lienzo.height = Math.round(imagen.naturalHeight * escala)
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  return lienzo.toDataURL('image/jpeg', calidad)
}
