import { BellRing, CircleDashed, DoorOpen, HandPlatter, Hourglass, Receipt, Utensils } from 'lucide-react'

// F31: estados de una mesa. El color va siempre con icono y texto (y la libre, además, con borde discontinuo).
// Etapa 9: se pinta con los tokens del tema oscuro del personal (TPV).
export const ESTADOS_MESA = {
  libre: { texto: 'Libre', Icono: CircleDashed, ficha: 'border-2 border-dashed border-control bg-papel', muestra: 'border-2 border-dashed border-control bg-papel' },
  // Etapa 10: libre de pedidos pero con la mesa abierta (clientes sentados que aún no han pedido).
  abierta: { texto: 'Abierta', Icono: DoorOpen, ficha: 'border-2 border-boli bg-papel', muestra: 'border-2 border-boli bg-papel' },
  esperando: { texto: 'Esperando comida', Icono: Hourglass, ficha: 'border-2 border-revisar-borde bg-revisar', muestra: 'border-2 border-revisar-borde bg-revisar' },
  para_servir: { texto: 'Para servir', Icono: HandPlatter, ficha: 'border-2 border-boli bg-boli text-white', muestra: 'border-2 border-boli bg-boli text-white' },
  comiendo: { texto: 'Comiendo', Icono: Utensils, ficha: 'border-2 border-boli/50 bg-boli-claro', muestra: 'border-2 border-boli/50 bg-boli-claro' },
}
export const TEXTO_LLAMADA = { camarero: 'Llama al camarero', cuenta: 'Pide la cuenta' }
export const ICONO_LLAMADA = { camarero: BellRing, cuenta: Receipt }

// Estado que se pinta: una mesa libre con sesión abierta sale como «Abierta».
export const estadoDe = (m) => (m.estado === 'libre' && m.sesion ? 'abierta' : m.estado)

// Etapa 10 (plan 18): «Abierta · 2 móviles · desde las 13:05».
export const moviles = (n) => `${n} ${n === 1 ? 'móvil' : 'móviles'}`

// Todas las mesas de la sala, sin zonas.
export const mesasDe = (sala) => sala?.zonas.flatMap((z) => z.mesas) ?? []
