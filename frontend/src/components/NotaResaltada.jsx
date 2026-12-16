// La nota literal, como texto, con cada alergia detectada rodeada a boli rojo.
export default function NotaResaltada({ nota, detecciones }) {
  const trozos = []
  let hasta = 0
  const marcas = detecciones
    .filter((d) => d.inicio !== null && !d.corregida)
    .sort((a, b) => a.inicio - b.inicio)
  for (const { inicio, fin } of marcas) {
    if (inicio < hasta) continue // mismo tramo: "marisco" son crustáceos y moluscos
    trozos.push(
      nota.slice(hasta, inicio),
      <span key={inicio} className="rodeado mx-2">
        {nota.slice(inicio, fin)}
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength="1" d="M18 7C45-1 92 2 97 18c4 15-35 21-58 19C15 35 1 28 4 17 7 8 30 3 60 5" />
        </svg>
      </span>,
    )
    hasta = fin
  }
  return <>{trozos}{nota.slice(hasta)}</>
}
