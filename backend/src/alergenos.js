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
// Ampliado (revisión de la IA, 16/12): grupos («del mar» = pescado, crustáceos y moluscos) y alérgenos ocultos
// habituales (salsa de soja → gluten, kimchi → pescado y crustáceos). Ante la duda se avisa de más: solo añade.
export const DICCIONARIO = {
  gluten: ['gluten', 'trigo', 'pan', 'harina', 'celiaco', 'celiaca', 'celiaquia', 'cebada', 'centeno', 'avena', 'espelta', 'kamut',
    'salsa de soja', 'seitan', 'cuscus', 'bulgur', 'tempura', 'rebozado', 'empanado', 'cerveza',
    // inglés (preguntas en inglés)
    'wheat', 'celiac', 'coeliac', 'barley', 'rye', 'oats', 'bread'],
  crustaceos: ['crustaceo', 'gamba', 'gambon', 'langostino', 'cigala', 'cangrejo', 'bogavante', 'langosta', 'percebe', 'carabinero', 'camaron', 'marisco',
    'del mar', 'frutos del mar', 'kimchi',
    'crustacean', 'shellfish', 'prawn', 'shrimp', 'crab', 'lobster', 'crayfish'],
  huevos: ['huevo', 'mayonesa', 'tortilla', 'yema', 'alioli',
    'egg', 'mayonnaise'],
  pescado: ['pescado', 'atun', 'anchoa', 'boqueron', 'merluza', 'bacalao', 'salmon',
    'del mar', 'frutos del mar', 'salsa de pescado', 'kimchi', 'surimi', 'sardina', 'lubina', 'dorada', 'rape', 'trucha', 'caballa',
    'fish', 'tuna', 'cod', 'anchovy', 'hake', 'sardine', 'trout', 'mackerel'],
  cacahuetes: ['cacahuete', 'mani', 'frutos secos', 'fruto seco',
    'peanut', 'nut'],
  soja: ['soja', 'tofu', 'edamame', 'miso', 'tempeh',
    'soya', 'soybean'],
  leche: ['leche', 'lactosa', 'lacteo', 'queso', 'nata', 'mantequilla', 'yogur', 'parmesano', 'cheddar', 'burrata', 'mozzarella', 'requeson', 'bechamel',
    'milk', 'dairy', 'lactose', 'cheese', 'cream', 'butter', 'yogurt', 'yoghurt'],
  frutos_cascara: ['nuez', 'nueces', 'almendra', 'avellana', 'anacardo', 'pistacho', 'pecana', 'pacana', 'macadamia', 'frutos de cascara', 'frutos secos', 'fruto seco',
    'pinon', 'pesto',
    'tree nut', 'tree nuts', 'almond', 'hazelnut', 'walnut', 'cashew', 'pistachio', 'pecan', 'macadamia nut'],
  apio: ['apio', 'celery'],
  mostaza: ['mostaza', 'mustard'],
  sesamo: ['sesamo', 'ajonjoli', 'tahini', 'tahin', 'hummus',
    'sesame'],
  sulfitos: ['sulfito', 'vino', 'vinagre',
    'sulphite', 'sulphites', 'sulfite', 'sulfites'],
  altramuces: ['altramuz', 'altramuces', 'lupin', 'lupine'],
  moluscos: ['molusco', 'mejillon', 'calamar', 'pulpo', 'sepia', 'almeja', 'chipiron', 'chopito', 'berberecho', 'ostra', 'navaja', 'vieira', 'marisco',
    'del mar', 'frutos del mar', 'concha', 'chirla', 'zamburina', 'caracol',
    'mollusc', 'mollusks', 'shellfish', 'squid', 'mussel', 'clam', 'oyster', 'octopus', 'cuttlefish'],
};

// Palabras y frases que indican que la nota habla de una alergia (6.1).
export const PALABRAS_ALERGIA = ['alerg', 'intoleran', 'celiac', 'celiaq', 'anafil'];
// También en tercera persona y en plural: «mi hija no puede tomar», «no podemos comer».
export const FRASES_ALERGIA = [
  ['no', 'puedo', 'comer'],
  ['no', 'puedo', 'tomar'],
  ['no', 'puede', 'comer'],
  ['no', 'puede', 'tomar'],
  ['no', 'pueden', 'comer'],
  ['no', 'pueden', 'tomar'],
  ['no', 'podemos', 'comer'],
  ['no', 'podemos', 'tomar'],
  ['no', 'tolera'],
  ['no', 'toleran'],
  ['no', 'tolero'],
  ['me', 'sienta', 'mal'],
];
