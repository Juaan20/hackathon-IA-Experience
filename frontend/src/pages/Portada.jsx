import { Link } from 'react-router'
import BotonTema from '../components/BotonTema.jsx'
import MapaLocales from '../components/MapaLocales.jsx'
import { LOCALES } from '../components/mapaDatos.js'
import NotaResaltada from '../components/NotaResaltada.jsx'

// Página pública (/): presenta La Comanda y lleva a /entrar. Estilo Trattoria (doc/diseno.md, sección 0).
const boton = 'inline-flex min-h-12 items-center justify-center rounded-full px-7 text-lg font-bold transition-[background-color,translate] motion-safe:hover:-translate-y-0.5'
const amarillo = `${boton} bg-sol text-tinta hover:bg-sol-fuerte`
const carbon = `${boton} bg-cocina text-cocina-texto hover:bg-black`
const marco = 'mx-auto max-w-7xl px-5 sm:px-10'

const CARACTERISTICAS = [
  {
    titulo: 'Avisos de alérgenos',
    captura: ['pedido', 780, 1600, 'Revisión del pedido en el móvil: la nota «es alérgica a la leche» y el aviso en rojo'],
    texto: 'Cada plato muestra los alérgenos que declara el dueño, y el cliente puede escribir su alergia con sus palabras antes de pedir.',
  },
  {
    titulo: 'Vista de cocina',
    captura: ['cocina', 1920, 1200, 'Pantalla de cocina con las comandas recibidas, en preparación y listas'],
    texto: 'Acceso exclusivo para cocina, con los pedidos en curso y el aviso de alergia en rojo antes de empezar el plato.',
  },
  {
    titulo: 'Panel del dueño',
    captura: ['panel', 1536, 1200, 'Panel del dueño con la caja, las mesas abiertas y las ventas de hoy'],
    texto: 'Editor de carta con categorías, fotos, precios y alérgenos, TPV y un panel con el día. Cada local tiene su propia cuenta.',
  },
]

const CINTAS = [
  ['top-[18%] -rotate-5', 'Croquetas · Gildas · Migas · Ternasco · '],
  ['top-[42%] rotate-3 cinta-hueca', 'Bacalao · Entrecot · Longaniza · Flan · '],
  ['top-[66%] -rotate-2', 'Torrija · Vermut · Garnacha · Chilindrón · '],
]

const NOTA = 'sin cebolla, es alérgica a la leche'
const INICIO = NOTA.indexOf('leche')

// Autores de las fotos de la portada: la licencia obliga a citarlos (lista completa en backend/demo/FOTOS.md).
const FOTOS = [
  ['Croquetas', 'Jonathan Pincas', 'CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Croquetas_Caseras_(7068664101).jpg'],
  ['Migas', 'Juan Emilio Prades Bel', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Migas_de_Pastor,_Maestrazgo.jpg'],
  ['Entrecot', 'Juan Emilio Prades Bel', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Entrecot_cocinado_a_la_brasa.jpg'],
  ['Ajoarriero', 'BocaDorada', 'CC BY-SA 2.0', 'https://commons.wikimedia.org/wiki/File:Ajoarriero.jpg'],
]

const retraso = (ms) => ({ '--retraso': `${ms}ms` })

export default function Portada() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-barra text-tinta">
      <title>La Comanda - Carta QR con avisos de alérgenos</title>

      <div className="fondo-oscuro relative isolate flex min-h-svh flex-col text-cocina-texto">
        <div className="fotos" aria-hidden="true">
          <img src="/fotos/croquetas.jpg" alt="" fetchPriority="high" />
          <img src="/fotos/migas.jpg" alt="" />
          <img src="/fotos/entrecot.jpg" alt="" />
        </div>

        <header className="px-5 sm:px-[3vw] flex w-full items-center justify-between gap-4 py-5">
          <Link to="/" className="titular text-lg whitespace-nowrap sm:text-2xl" aria-label="La Comanda, inicio">La Comanda</Link>
          <nav aria-label="Principal" className="flex items-center gap-3 sm:gap-5">
            <a href="#que-es" className="hidden font-semibold underline-offset-4 hover:underline sm:inline">Cómo funciona</a>
            <BotonTema className="hover:bg-white/15" />
            <Link to="/entrar" className={`${amarillo} min-h-11 px-5 text-base`}>Entrar</Link>
          </nav>
        </header>

        {/* Letras gigantes con el plato, el sello y el tique encima, como un cartel de tasca */}
        <div className="relative flex flex-1 flex-col justify-between gap-8 px-5 pt-2 pb-8 sm:px-[3vw]">
          <h1 className="letras-cartel">
            <span className="linea-cartel"><span>A la</span></span>{' '}
            <span className="linea-cartel md:pl-[13vw]"><span style={retraso(160)}>mesa</span></span>
          </h1>

          <div aria-hidden="true" className="relative h-60 sm:h-72 md:static md:h-auto">
            <div className="plato-bota absolute top-0 -right-12 w-60 sm:w-72 rounded-full shadow-[0_22px_0_rgb(28_14_8/0.45)] md:top-0 md:right-[3vw] md:w-[min(33vw,58svh)]" style={retraso(350)}>
              <div className="plato-redondo plato-gira"><img src="/fotos/ajoarriero.jpg" alt="" /></div>
            </div>
            <Sello />
            <div className="tique-cae absolute top-8 left-0 z-10 w-64 md:top-auto md:right-[5vw] md:bottom-8 md:left-auto md:w-80" style={retraso(900)}>
              <div className="-rotate-5 drop-shadow-[0_18px_24px_rgb(28_14_8/0.5)]">
                <div className="tique bg-white px-5 pt-5 pb-9 text-tinta">
                  <p className="flex justify-between text-xl font-bold"><span>Mesa 4</span><span className="tabular-nums">13:42</span></p>
                  <p className="mt-1">1 × Croquetas de jamón</p>
                  <p className="nota-escrita mt-2 font-boli text-2xl leading-snug text-boligrafo">
                    <NotaResaltada nota={NOTA} detecciones={[{ inicio: INICIO, fin: NOTA.length, corregida: false }]} />
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="aparece relative z-10 md:max-w-[52vw]" style={retraso(600)}>
            <p className="max-w-xl text-xl font-semibold sm:text-2xl">Cada plato, con sus alérgenos a la vista.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/entrar" className={amarillo}>Entrar a mi restaurante</Link>
              <a href="#que-es" className={carbon}>Cómo funciona</a>
            </div>
          </div>
        </div>
      </div>

      <main>
        <div aria-hidden="true" className="relative h-[clamp(15rem,32vw,24rem)] overflow-hidden">
          {CINTAS.map(([clases, texto]) => (
            <div key={texto} className={`cinta titular text-[clamp(1.8rem,5vw,4.2rem)] ${clases}`}><span>{texto.repeat(6)}</span></div>
          ))}
        </div>

        <section id="que-es" className={`${marco} scroll-mt-8 pb-20`}>
          <h2 className="titular max-w-4xl text-[clamp(1.8rem,4.6vw,3.75rem)] leading-[1.02] font-light">Cómo funciona en la mesa, la cocina y el panel</h2>
          {/* El móvil ocupa la columna izquierda entera; cocina y panel van apilados a su lado */}
          <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[1fr_1.9fr]">
            {CARACTERISTICAS.map(({ titulo, texto, captura: [archivo, ancho, alto, alt] }, i) => (
              <article key={titulo} className={i === 0 ? 'lg:row-span-2' : ''}>
                <img
                  src={`/capturas/${archivo}.webp`} alt={alt} width={ancho} height={alto} loading="lazy"
                  className={i === 0
                    ? 'mx-auto h-auto w-full max-w-80 rounded-[2.5rem] border-8 border-tinta lg:mx-0 lg:max-w-none'
                    : 'aspect-16/10 w-full rounded-2xl border-4 border-tinta object-cover object-top'}
                />
                <h3 className="titular mt-5 text-2xl">{titulo}</h3>
                <p className="mt-2 max-w-prose text-lg text-tinta-suave">{texto}</p>
              </article>
            ))}
          </div>
          <h3 id="titulo-video" className="titular mt-16 text-2xl">Míralo en un minuto</h3>
          <video
            controls playsInline preload="none" loading="lazy" width="1280" height="720"
            poster="/video/presentacion.webp" src="/video/presentacion.mp4" aria-labelledby="titulo-video"
            className="mt-5 aspect-video h-auto w-full rounded-2xl border-4 border-tinta bg-cocina"
          />
        </section>

        <section id="locales" className={`${marco} grid scroll-mt-8 items-center gap-10 pb-20 lg:grid-cols-[1fr_1.6fr]`}>
          <h2>
            <span className="letras-numero block">{LOCALES.length}</span>{' '}
            <span className="titular mt-4 block text-[clamp(1.8rem,3.4vw,3rem)] leading-[1.02] font-light">locales de toda España usan La Comanda</span>
          </h2>
          <figure>
            <MapaLocales className="w-full" />
          </figure>
        </section>

        <section className="bg-sol py-20 text-center">
          <div className={marco}>
            <h2 className="titular text-[clamp(1.8rem,5vw,4rem)] leading-[1.02] font-light">Tu carta, tus alérgenos, tu cocina</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg">
              Entra con tu cuenta y configura tu restaurante en pocos minutos.
            </p>
            <Link to="/entrar" className={`${carbon} mt-8`}>Entrar a mi restaurante</Link>
          </div>
        </section>
      </main>

      <footer className="fondo-oscuro bg-cocina py-8 text-sm text-cocina-suave">
        <div className={`${marco} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>© 2026 La Comanda · Proyecto de hackathon</span>
            <Link to="/entrar" className="font-semibold text-sol underline underline-offset-4">Acceso para locales</Link>
          </div>
          <p>
            Fotos de Wikimedia Commons:{' '}
            {FOTOS.map(([plato, autor, licencia, url], i) => (
              <span key={plato}>{i > 0 && ', '}<a href={url} className="underline underline-offset-2 hover:text-cocina-texto">{plato}</a> de {autor} ({licencia})</span>
            ))}.
          </p>
        </div>
      </footer>
    </div>
  )
}

// Sello que gira con el lema.
function Sello() {
  return (
    <svg viewBox="0 0 130 130" className="marron-fijo plato-gira absolute top-[4vh] left-[39vw] hidden w-32 md:block">
      <circle cx="65" cy="65" r="64" className="fill-sol" />
      <path id="sello-lema" d="M65 65m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" fill="none" />
      <text className="fill-tinta text-[15.5px] font-bold"><textPath href="#sello-lema" textLength="284">La nota que no se pierde · La Comanda ·</textPath></text>
      <circle cx="65" cy="65" r="17" className="fill-tinta" />
    </svg>
  )
}
