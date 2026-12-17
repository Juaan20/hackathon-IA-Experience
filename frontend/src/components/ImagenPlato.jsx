// Etapa 7 (F37): imagen de un plato. Con foto (URL de la API o data URL recién elegida) ocupa toda la caja, recortada;
// sin foto, el dibujo de siempre, centrado y con aire. `className` da el tamaño de la caja (p. ej. "size-22").
export const esFoto = (imagen) => typeof imagen === 'string' && (imagen.startsWith('/api/') || imagen.startsWith('data:'))

export default function ImagenPlato({ imagen, className = 'size-16', agotado = false, perezosa = true }) {
  const apagada = agotado ? 'opacity-45 grayscale' : ''
  if (esFoto(imagen)) {
    return (
      <img
        src={imagen}
        alt=""
        loading={perezosa ? 'lazy' : undefined}
        className={`shrink-0 rounded-xl bg-linea object-cover ${className} ${apagada}`}
      />
    )
  }
  return (
    <span className={`dibujo-plato grid shrink-0 place-items-center rounded-xl bg-boli-claro ${className} ${apagada}`}>
      <img src={imagen} alt="" loading={perezosa ? 'lazy' : undefined} className="size-[72%]" />
    </span>
  )
}
