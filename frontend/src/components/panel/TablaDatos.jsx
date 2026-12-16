// La gemela en tabla de cada gráfica: los mismos datos sin depender del color ni del puntero.
export default function TablaDatos({ titulo, columnas, filas }) {
  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-boli underline underline-offset-2">Ver los datos en una tabla</summary>
      <div className="mt-2 max-h-72 overflow-auto">
        <table className="w-full text-left">
          <caption className="sr-only">{titulo}</caption>
          <thead className="sticky top-0 border-b-2 border-linea bg-papel text-tinta-suave">
            <tr>{columnas.map((c, i) => <th key={c} scope="col" className={`py-2 font-semibold ${i ? 'pl-3 text-right' : ''}`}>{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-rejilla">
            {filas.map(([primera, ...resto]) => (
              <tr key={primera}>
                <th scope="row" className="py-1.5 font-normal">{primera}</th>
                {resto.map((v, i) => <td key={i} className="py-1.5 pl-3 text-right tabular-nums">{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
