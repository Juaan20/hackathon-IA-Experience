import { Link } from 'react-router'
import { ChefHat, LayoutDashboard, QrCode, TriangleAlert } from 'lucide-react'

// Página pública (/): presenta La Comanda y lleva a /entrar. Adaptada de la landing «Pedidos Seguros».
const boton = 'inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-bold transition-colors'
const botonPrincipal = `${boton} bg-boli text-white hover:bg-boli-fuerte`
const botonSecundario = `${boton} border-2 border-boli text-boli hover:bg-boli hover:text-white`

const CARACTERISTICAS = [
  {
    icono: TriangleAlert,
    titulo: 'Avisos de alérgenos',
    texto: 'Cada plato muestra los alérgenos que declara el dueño, y el cliente puede escribir su alergia con sus palabras antes de pedir.',
  },
  {
    icono: LayoutDashboard,
    titulo: 'Panel del dueño',
    texto: 'Editor de carta con categorías, fotos, precios y alérgenos, TPV y un panel con el día. Cada local tiene su propia cuenta.',
  },
  {
    icono: ChefHat,
    titulo: 'Vista de cocina',
    texto: 'Acceso exclusivo para cocina, con los pedidos en curso y el aviso de alergia en rojo antes de empezar el plato.',
  },
]

export default function Portada() {
  return (
    <div className="min-h-dvh bg-barra text-tinta">
      <title>La Comanda - Carta QR con avisos de alérgenos</title>

      <header className="sticky top-0 z-10 border-b border-linea bg-barra/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="titular text-2xl" aria-label="La Comanda, inicio">La Comanda</Link>
          <nav aria-label="Principal" className="flex items-center gap-6">
            <a href="#que-es" className="hidden font-semibold text-tinta-suave hover:text-tinta sm:inline">Qué es</a>
            <Link to="/entrar" className={`${botonPrincipal} min-h-11 px-5`}>Entrar</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-sm font-bold tracking-widest text-boli uppercase">Para restaurantes</p>
            <h1 className="titular mt-4 text-[clamp(2.5rem,6vw,4rem)] leading-[0.95]">
              Cada plato, con sus alérgenos a la vista
            </h1>
            <p className="mt-6 max-w-xl text-lg text-tinta-suave">
              Tus clientes escanean el QR de la mesa, ven qué contiene cada plato y piden desde su móvil. Tú gestionas
              la carta, el TPV y la cocina desde un único panel.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/entrar" className={botonPrincipal}>Entrar a mi restaurante</Link>
              <a href="#que-es" className={botonSecundario}>Cómo funciona</a>
            </div>
          </div>

          <div aria-hidden="true" className="mx-auto w-full max-w-sm rounded-[2rem] bg-papel p-5 shadow-xl ring-8 ring-tinta">
            <div className="mb-4 flex items-center justify-between text-sm text-tinta-suave">
              <span className="inline-flex items-center gap-1.5"><QrCode className="size-4" /> Mesa 4</span>
              <span>Pedido nuevo</span>
            </div>
            <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-alergia bg-alergia-claro p-3.5">
              <div>
                <strong className="block">Arroz meloso de setas</strong>
                <small className="text-tinta-suave">Contiene: crustáceos, leche</small>
              </div>
              <span className="rounded-full bg-alergia px-2.5 py-1 text-xs font-bold text-white">Alérgenos</span>
            </div>
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-linea p-3.5">
              <div>
                <strong className="block">Ensalada de quinoa</strong>
                <small className="text-tinta-suave">Ningún alérgeno declarado por el local</small>
              </div>
              <span className="rounded-full bg-exito px-2.5 py-1 text-xs font-bold text-white">Informado</span>
            </div>
            <div className="rounded-xl bg-boli p-3.5 text-center font-bold text-white">Enviar a cocina</div>
          </div>
        </section>

        <section id="que-es" className="scroll-mt-16 bg-papel py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <p className="text-sm font-bold tracking-widest text-boli uppercase">Qué es</p>
            <h2 className="titular mt-3 max-w-xl text-4xl">Pensada para la mesa, la cocina y el dueño</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {CARACTERISTICAS.map(({ icono: Icono, titulo, texto }) => (
                <article key={titulo} className="rounded-2xl border border-linea bg-barra p-7">
                  <span aria-hidden="true" className="grid size-12 place-items-center rounded-xl bg-boli-claro text-boli">
                    <Icono className="size-6" />
                  </span>
                  <h3 className="titular mt-5 text-2xl">{titulo}</h3>
                  <p className="mt-2 text-tinta-suave">{texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="rounded-3xl bg-boli px-6 py-14 text-center text-white sm:px-12">
            <h2 className="titular text-4xl">Tu carta, tus alérgenos, tu cocina</h2>
            <p className="mx-auto mt-3 max-w-xl text-lg opacity-90">
              Entra con tu cuenta y configura tu restaurante en pocos minutos.
            </p>
            <Link to="/entrar" className={`${boton} mt-8 bg-white text-boli hover:bg-boli-claro`}>Entrar a mi restaurante</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-linea py-7 text-sm text-tinta-suave">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 sm:px-8">
          <span>© 2026 La Comanda · Proyecto de hackathon</span>
          <Link to="/entrar" className="font-semibold text-boli underline">Acceso para locales</Link>
        </div>
      </footer>
    </div>
  )
}
