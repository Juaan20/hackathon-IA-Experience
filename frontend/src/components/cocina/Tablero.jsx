import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { leerBarra, leerCarta, leerCocina } from '../../api.js'
import { useConsulta } from '../../usarConsulta.js'
import AvisoApp from '../AvisoApp.jsx'
import Comanda from './Comanda.jsx'
import { ESTACIONES } from './estaciones.js'
import { guardarSonido, leerSonido, pitar, prepararSonido } from './pitido.js'
import { useAhora } from './tiempo.js'

const PANTALLAS = {
  cocina: {
    titulo: 'Cocina',
    leer: leerCocina,
    columnas: [['recibido', 'Recibido'], ['preparando', 'Preparando'], ['listo', 'Listo']],
    rejilla: 'md:grid-cols-3',
    vacio: 'Sin comandas. Las nuevas aparecen aquí solas.',
  },
  barra: {
    titulo: 'Barra',
    leer: leerBarra,
    columnas: [['recibido', 'Pedido'], ['listo', 'Listo']],
    rejilla: 'md:grid-cols-2',
    vacio: 'Sin pedidos de barra. Los nuevos aparecen aquí solos.',
  },
}

// Pantalla oscura de cocina o de barra (F28, F32): columnas por estado, cronómetro y pitido al entrar una comanda nueva.
// `incrustado` (plan 17.4): dentro del TPV, sin cabecera de página (el TPV ya tiene la suya y su botón de sonido).
export default function Tablero({ estacion = 'cocina', incrustado = false }) {
  const pantalla = PANTALLAS[estacion]
  const { campo } = ESTACIONES[estacion]
  const { datos: carta } = useConsulta((previa) => previa ?? leerCarta(), 2500)
  const { datos: pedidos, sinConexion, escribir } = useConsulta(async () => (await pantalla.leer()).pedidos, 2000)
  const ahora = useAhora()
  const [sonido, setSonido] = useState(leerSonido)

  // Pitido solo si llega un código que no estaba: la primera carga no suena.
  const vistos = useRef(null)
  useEffect(() => {
    if (!pedidos) return
    const codigos = pedidos.map((p) => p.codigo)
    if (vistos.current && sonido && codigos.some((c) => !vistos.current.has(c))) pitar()
    vistos.current = new Set([...(vistos.current ?? []), ...codigos])
  }, [pedidos, sonido])

  function cambiarSonido() {
    const nuevo = !sonido
    setSonido(nuevo)
    guardarSonido(nuevo)
    if (nuevo) {
      prepararSonido() // el toque desbloquea el audio del navegador
      pitar()
    }
  }

  function alCambiar(nuevo) {
    escribir((previos) => previos?.map((p) => (p.codigo === nuevo.codigo ? { ...p, ...nuevo, otras_lineas: nuevo.otras_lineas ?? p.otras_lineas } : p)) ?? null)
  }

  const Contenedor = incrustado ? 'section' : 'main'
  return (
    <>
      {!incrustado && <title>{`${pantalla.titulo} - ${carta?.restaurante ?? 'La Comanda'}`}</title>}
      <Contenedor
        aria-label={incrustado ? pantalla.titulo : undefined}
        className={incrustado ? 'cocina min-h-full bg-cocina p-4 text-lg text-cocina-texto' : 'cocina min-h-dvh bg-cocina p-5 text-xl text-cocina-texto'}
      >
        <div className={`flex flex-wrap items-center justify-between gap-3 ${incrustado ? 'hidden' : ''}`}>
          <h1 className="titular text-4xl">{pantalla.titulo}{carta ? ` · ${carta.restaurante}` : ''}</h1>
          <button
            type="button"
            onClick={cambiarSonido}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-cocina-borde px-5 font-semibold hover:bg-cocina-ficha"
          >
            {sonido ? <Volume2 aria-hidden="true" className="size-6" /> : <VolumeX aria-hidden="true" className="size-6" />}
            {sonido ? 'Sonido sí' : 'Sonido no'}
          </button>
        </div>
        {sinConexion && <div className="mt-3"><AvisoApp rol="status">Sin conexión, reintentando</AvisoApp></div>}

        {pedidos?.length === 0 ? (
          <p className="px-6 py-12 text-center text-cocina-suave">{pantalla.vacio}</p>
        ) : (
          <div className={`mt-4 grid items-start gap-4 ${pantalla.rejilla}`}>
            {pantalla.columnas.map(([estado, titulo]) => {
              const deLaColumna = pedidos?.filter((p) => p[campo] === estado) ?? []
              return (
                <section key={estado} aria-label={titulo} className="min-w-0">
                  <h2 className="border-b-[6px] border-sol pb-2 text-xl font-bold">
                    {titulo}
                    {pedidos && <span className="ml-2 font-semibold text-sol tabular-nums">{deLaColumna.length}</span>}
                  </h2>
                  <div className="space-y-4">
                    {deLaColumna.map((pedido) => (
                      <Comanda
                        key={pedido.codigo}
                        pedido={pedido}
                        estacion={estacion}
                        ahora={ahora}
                        alergenos={carta?.alergenos}
                        alCambiar={alCambiar}
                      />
                    ))}
                    {!pedidos && <div className="h-48 rounded-lg bg-cocina-ficha motion-safe:animate-pulse" />}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </Contenedor>
    </>
  )
}
