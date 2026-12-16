// Los 14 alérgenos del anexo II, en el orden que usan la carta y los avisos (plan 6.1 y 7.3).
export const ALERGENOS = [
  { codigo: 'gluten', nombre: 'gluten' },
  { codigo: 'crustaceos', nombre: 'crustáceos' },
  { codigo: 'huevos', nombre: 'huevos' },
  { codigo: 'pescado', nombre: 'pescado' },
  { codigo: 'cacahuetes', nombre: 'cacahuetes' },
  { codigo: 'soja', nombre: 'soja' },
  { codigo: 'leche', nombre: 'leche' },
  { codigo: 'frutos_cascara', nombre: 'frutos de cáscara' },
  { codigo: 'apio', nombre: 'apio' },
  { codigo: 'mostaza', nombre: 'mostaza' },
  { codigo: 'sesamo', nombre: 'sésamo' },
  { codigo: 'sulfitos', nombre: 'sulfitos' },
  { codigo: 'altramuces', nombre: 'altramuces' },
  { codigo: 'moluscos', nombre: 'moluscos' },
];

export const CODIGOS = ALERGENOS.map((a) => a.codigo);
export const NOMBRE = Object.fromEntries(ALERGENOS.map((a) => [a.codigo, a.nombre]));

// Diccionario de 6.1. Se normaliza (sin tildes, minúsculas) al compilarlo en notas.js.
export const DICCIONARIO = {
  gluten: ['gluten', 'trigo', 'pan', 'harina', 'celiaco', 'celiaca', 'celiaquia', 'cebada', 'centeno', 'avena', 'espelta', 'kamut'],
  crustaceos: ['crustaceo', 'gamba', 'gambon', 'langostino', 'cigala', 'cangrejo', 'bogavante', 'langosta', 'percebe', 'carabinero', 'camaron', 'marisco'],
  huevos: ['huevo', 'mayonesa', 'tortilla', 'yema'],
  pescado: ['pescado', 'atun', 'anchoa', 'boqueron', 'merluza', 'bacalao', 'salmon'],
  cacahuetes: ['cacahuete', 'mani', 'frutos secos', 'fruto seco'],
  soja: ['soja', 'tofu', 'edamame'],
  leche: ['leche', 'lactosa', 'lacteo', 'queso', 'nata', 'mantequilla', 'yogur', 'parmesano', 'cheddar', 'burrata'],
  frutos_cascara: ['nuez', 'nueces', 'almendra', 'avellana', 'anacardo', 'pistacho', 'pecana', 'pacana', 'macadamia', 'frutos de cascara', 'frutos secos', 'fruto seco'],
  apio: ['apio'],
  mostaza: ['mostaza'],
  sesamo: ['sesamo', 'ajonjoli', 'tahini', 'hummus'],
  sulfitos: ['sulfito', 'vino'],
  altramuces: ['altramuz', 'altramuces'],
  moluscos: ['molusco', 'mejillon', 'calamar', 'pulpo', 'sepia', 'almeja', 'chipiron', 'chopito', 'berberecho', 'ostra', 'navaja', 'vieira', 'marisco'],
};

// Palabras y frases que indican que la nota habla de una alergia (6.1).
export const PALABRAS_ALERGIA = ['alerg', 'intoleran', 'celiac', 'celiaq', 'anafil'];
export const FRASES_ALERGIA = [
  ['no', 'puedo', 'comer'],
  ['no', 'puedo', 'tomar'],
  ['no', 'tolera'],
  ['no', 'tolero'],
  ['me', 'sienta', 'mal'],
];
