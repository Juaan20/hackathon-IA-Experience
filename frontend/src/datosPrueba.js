// Solo para tests. Son los JSON de docs/plan.md 7.3; el Pollo (12) sale de la tabla del seed.
const NOMBRES = {
  gluten: 'gluten', crustaceos: 'crustáceos', huevos: 'huevos', pescado: 'pescado', cacahuetes: 'cacahuetes', soja: 'soja', leche: 'leche',
  frutos_cascara: 'frutos de cáscara', apio: 'apio', mostaza: 'mostaza', sesamo: 'sésamo', sulfitos: 'sulfitos', altramuces: 'altramuces', moluscos: 'moluscos',
}

export const CARTA = {
  restaurante_id: 'lacomanda',
  restaurante: 'La Comanda',
  mesas: 15,
  alergenos: Object.entries(NOMBRES).map(([codigo, nombre]) => ({ codigo, nombre })),
  categorias: [{ id: 2, nombre: 'Principales', orden: 2 }, { id: 3, nombre: 'Postres', orden: 3 }],
  platos: [
    {
      id: 7,
      nombre: 'Arroz meloso de setas',
      categoria_id: 2,
      imagen: '/platos/7.svg',
      descripcion: 'Arroz cremoso con setas de temporada y parmesano.',
      precio_centimos: 1500,
      ficha_revisada: true,
      ingredientes: [{ nombre: 'arroz', alergenos: [] }, { nombre: 'fumet de gamba', alergenos: ['crustaceos'] }],
      alergenos: ['crustaceos', 'leche', 'sulfitos'],
      trazas: [],
    },
    {
      id: 12,
      nombre: 'Pollo asado con limón',
      categoria_id: 2,
      imagen: '/platos/12.svg',
      descripcion: 'Con patata y romero.',
      precio_centimos: 1200,
      ficha_revisada: true,
      ingredientes: [{ nombre: 'pollo', alergenos: [] }, { nombre: 'limón', alergenos: [] }],
      alergenos: [],
      trazas: [],
    },
    {
      id: 14,
      nombre: 'Tarta del día',
      categoria_id: 3,
      imagen: '/platos/14.svg',
      descripcion: 'Pregunta al personal por la de hoy.',
      precio_centimos: 600,
      ficha_revisada: false,
      ingredientes: [],
      alergenos: [],
      trazas: [],
    },
  ],
}

export const NOTA = 'sin cebolla, es alérgica al marisco'

// Borrador de la primera ronda de la demo: hay choque.
export const ARROZ = {
  codigo: '0b9f5a52-6c1e-4a57-9d0e-3f6f0c1f7a11',
  numero: 1843,
  mesa: 4,
  estado: 'borrador',
  creado_en: '2026-12-16T12:41:10.000Z',
  enviado_en: null,
  aviso_visto_en: null,
  requiere_aviso: true,
  modo: 'diccionario',
  total_centimos: 1500,
  alergenos_marcados: [],
  alergenos_activos: ['crustaceos', 'moluscos'],
  lineas: [
    {
      id: 9012,
      plato_id: 7,
      nombre: 'Arroz meloso de setas',
      cantidad: 1,
      precio_centimos: 1500,
      nota: NOTA,
      modificaciones: ['sin cebolla'],
      detecciones: [
        { alergeno: 'crustaceos', origen: 'diccionario', texto: 'marisco', inicio: 28, fin: 35, corregida: false },
        { alergeno: 'moluscos', origen: 'diccionario', texto: 'marisco', inicio: 28, fin: 35, corregida: false },
      ],
      sin_entender: null,
      revisar: false,
      avisos: [
        {
          tipo: 'ingrediente',
          alergeno: 'crustaceos',
          ingredientes: ['fumet de gamba'],
          mensaje: 'La ficha indica crustáceos: fumet de gamba.',
        },
      ],
    },
  ],
}

// Borrador de la segunda ronda: alergia recordada, sin choque.
export const POLLO = {
  ...ARROZ,
  codigo: '5d1c7e0a-2b34-4f0e-8a55-9c1d2e3f4a5b',
  numero: 1844,
  requiere_aviso: false,
  total_centimos: 1200,
  alergenos_marcados: ['crustaceos', 'moluscos'],
  lineas: [
    {
      id: 9013,
      plato_id: 12,
      nombre: 'Pollo asado con limón',
      cantidad: 1,
      precio_centimos: 1200,
      nota: '',
      modificaciones: [],
      detecciones: [],
      sin_entender: null,
      revisar: false,
      avisos: [],
    },
  ],
}

export const enviado = (pedido) => ({ ...pedido, estado: 'recibido', enviado_en: '2026-12-16T12:42:00.000Z' })
export const visto = (pedido) => ({ ...enviado(pedido), aviso_visto_en: '2026-12-16T12:43:00.000Z' })
