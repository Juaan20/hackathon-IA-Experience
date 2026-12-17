import { DoorClosed, LoaderCircle, QrCode, RefreshCw, WifiOff } from 'lucide-react'
import { botonPrincipal } from '../../estilos.js'
import { useIdioma } from '../../idioma.js'

// Etapa 10 (plan 18): avisos de la sesión de mesa en el móvil del cliente.
// `estado`: uniendo | cerrada (409 mesa_cerrada) | terminada (403 sesion_no_valida) | error (sin conexión).
// Con la mesa abierta no se pinta nada. `ref` permite llevar el foco aquí si se intenta pedir sin sesión.
const AVISOS = {
  cerrada: { Icono: DoorClosed, titulo: 'mesaCerradaTitulo', texto: 'mesaCerradaTexto', boton: 'reintentarMesa' },
  terminada: { Icono: QrCode, titulo: 'sesionTerminadaTitulo', texto: 'sesionTerminadaTexto', boton: null },
  error: { Icono: WifiOff, titulo: 'errorUnirseTitulo', texto: 'errorUnirseTexto', boton: 'reintentar' },
}

export default function EstadoSesion({ ref, estado, intentos = 0, comprobando = false, alReintentar }) {
  const { t } = useIdioma()

  if (estado === 'uniendo' && !comprobando) {
    return (
      <p ref={ref} tabIndex={-1} role="status" className="flex items-center gap-2 px-1 font-semibold text-tinta-suave outline-none">
        <LoaderCircle aria-hidden="true" className="size-5 shrink-0 motion-safe:animate-spin" />
        {t.uniendoMesa}
      </p>
    )
  }

  const aviso = AVISOS[estado]
  if (!aviso) return null
  const { Icono } = aviso
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="titulo-sesion-mesa"
      className="rounded-xl border-2 border-boli bg-papel p-4 text-center shadow-sm outline-none focus-visible:outline-3 focus-visible:outline-boli"
    >
      <span aria-hidden="true" className="mx-auto grid size-14 place-items-center rounded-full bg-boli-claro text-boli">
        <Icono className="size-7" />
      </span>
      <h2 id="titulo-sesion-mesa" className="titular mt-3 text-2xl leading-tight">{t[aviso.titulo]}</h2>
      <p className="mt-1 text-lg text-tinta-suave">{t[aviso.texto]}</p>
      <div aria-live="polite">
        {estado === 'cerrada' && intentos > 0 && !comprobando && (
          <p className="mt-2 font-semibold text-tinta">{t.mesaCerradaOtraVez}</p>
        )}
      </div>
      {aviso.boton && (
        <button
          type="button"
          onClick={alReintentar}
          disabled={comprobando}
          className={`mt-4 inline-flex items-center justify-center gap-2 ${botonPrincipal}`}
        >
          <RefreshCw aria-hidden="true" className={`size-5 shrink-0 ${comprobando ? 'motion-safe:animate-spin' : ''}`} />
          {comprobando ? t.comprobandoMesa : t[aviso.boton]}
        </button>
      )}
    </section>
  )
}
