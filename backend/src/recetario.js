// Etapa 7 (plan 14, F38): recetario de platos habituales de bar y restaurante en España.
// Se usa sin clave de IA, si la IA falla o para completar lo que la IA reconoce. Siempre es una PROPUESTA:
// el dueño revisa ingredientes y alérgenos antes de marcar la ficha como revisada.
import { normalizar } from './notas.js';

// [claves (cualquiera vale; todas sus palabras deben estar en el nombre), nombre, descripción, ingredientes [nombre, alérgenos], trazas]
const RECETAS = [
  [['croqueta'], 'Croquetas', 'Croquetas caseras de bechamel rebozadas.', [['bechamel (harina, leche y mantequilla)', ['gluten', 'leche']], ['jamón serrano', []], ['huevo', ['huevos']], ['pan rallado', ['gluten']], ['aceite de oliva', []]], []],
  [['tortilla patata', 'tortilla espanola', 'tortilla'], 'Tortilla de patatas', 'Tortilla de patatas jugosa.', [['huevo', ['huevos']], ['patata', []], ['cebolla', []], ['aceite de oliva', []], ['sal', []]], []],
  [['bravas'], 'Patatas bravas', 'Patatas fritas con salsa brava y alioli.', [['patata', []], ['salsa brava (pimentón y harina)', ['gluten']], ['alioli (huevo y ajo)', ['huevos']], ['aceite de oliva', []]], []],
  [['ensaladilla'], 'Ensaladilla rusa', 'Ensaladilla con atún y mayonesa.', [['patata', []], ['zanahoria', []], ['guisantes', []], ['atún', ['pescado']], ['mayonesa', ['huevos']], ['huevo cocido', ['huevos']], ['aceitunas', []]], ['mostaza']],
  [['calamar'], 'Calamares', 'Calamares rebozados y fritos con limón.', [['calamar', ['moluscos']], ['harina de trigo', ['gluten']], ['aceite de oliva', []], ['limón', []]], ['crustaceos', 'pescado']],
  [['gamba ajillo', 'gambas', 'langostino'], 'Gambas al ajillo', 'Gambas salteadas con ajo y guindilla.', [['gamba', ['crustaceos']], ['ajo', []], ['guindilla', []], ['aceite de oliva', []], ['vino blanco', ['sulfitos']]], []],
  [['pulpo'], 'Pulpo a la gallega', 'Pulpo cocido con pimentón y aceite.', [['pulpo', ['moluscos']], ['patata', []], ['pimentón', []], ['aceite de oliva', []], ['sal gorda', []]], []],
  [['paella marisco', 'arroz marisco', 'arroz a banda'], 'Paella de marisco', 'Arroz con marisco y caldo de pescado.', [['arroz', []], ['gamba', ['crustaceos']], ['mejillón', ['moluscos']], ['calamar', ['moluscos']], ['caldo de pescado', ['pescado', 'crustaceos']], ['tomate', []], ['azafrán', []]], ['apio']],
  [['paella'], 'Paella', 'Paella valenciana de pollo y verduras.', [['arroz', []], ['pollo', []], ['conejo', []], ['judía verde', []], ['garrofó', []], ['tomate', []], ['azafrán', []], ['aceite de oliva', []]], ['apio']],
  [['arroz negro'], 'Arroz negro', 'Arroz con tinta de calamar y alioli.', [['arroz', []], ['tinta de calamar', ['moluscos']], ['sepia', ['moluscos']], ['caldo de pescado', ['pescado']], ['alioli', ['huevos']]], ['crustaceos']],
  [['risotto', 'arroz setas', 'arroz meloso'], 'Arroz meloso de setas', 'Arroz cremoso con setas y queso.', [['arroz', []], ['setas', []], ['caldo de verduras', ['apio']], ['parmesano', ['leche']], ['mantequilla', ['leche']], ['vino blanco', ['sulfitos']]], []],
  [['fideua'], 'Fideuá', 'Fideos con marisco y alioli.', [['fideos', ['gluten']], ['gamba', ['crustaceos']], ['calamar', ['moluscos']], ['caldo de pescado', ['pescado']], ['alioli', ['huevos']]], []],
  [['gazpacho'], 'Gazpacho', 'Sopa fría de tomate y verduras.', [['tomate', []], ['pepino', []], ['pimiento', []], ['ajo', []], ['pan', ['gluten']], ['vinagre de vino', ['sulfitos']], ['aceite de oliva', []]], []],
  [['salmorejo'], 'Salmorejo', 'Crema fría de tomate y pan con huevo y jamón.', [['tomate', []], ['pan', ['gluten']], ['ajo', []], ['aceite de oliva', []], ['huevo cocido', ['huevos']], ['jamón serrano', []]], []],
  [['ensalada cesar'], 'Ensalada César', 'Lechuga, pollo, picatostes y salsa César.', [['lechuga', []], ['pollo', []], ['picatostes', ['gluten']], ['parmesano', ['leche']], ['salsa César (huevo, anchoa y mostaza)', ['huevos', 'pescado', 'mostaza']]], []],
  [['burrata'], 'Ensalada de tomate y burrata', 'Tomate con burrata y pesto.', [['tomate', []], ['burrata', ['leche']], ['pesto (albahaca, piñones y queso)', ['frutos_cascara', 'leche']], ['aceite de oliva', []]], []],
  [['ensalada'], 'Ensalada mixta', 'Lechuga, tomate, cebolla, atún, huevo y aceitunas.', [['lechuga', []], ['tomate', []], ['cebolla', []], ['atún', ['pescado']], ['huevo cocido', ['huevos']], ['aceitunas', []], ['vinagre de vino', ['sulfitos']]], []],
  [['hamburguesa', 'burger'], 'Hamburguesa', 'Hamburguesa de ternera con queso.', [['pan de hamburguesa', ['gluten', 'sesamo']], ['carne de ternera', []], ['queso cheddar', ['leche']], ['lechuga', []], ['tomate', []], ['salsa (mostaza y mayonesa)', ['mostaza', 'huevos']]], ['soja']],
  [['pizza'], 'Pizza', 'Pizza de tomate y mozzarella.', [['masa de pizza (harina de trigo)', ['gluten']], ['tomate', []], ['mozzarella', ['leche']], ['orégano', []], ['aceite de oliva', []]], ['soja', 'sesamo']],
  [['lasana'], 'Lasaña', 'Lasaña de carne con bechamel gratinada.', [['pasta de lasaña', ['gluten', 'huevos']], ['carne picada', []], ['tomate', []], ['bechamel', ['gluten', 'leche']], ['queso rallado', ['leche']]], ['apio']],
  [['carbonara', 'espagueti', 'macarrones', 'pasta'], 'Pasta', 'Pasta con salsa.', [['pasta de trigo', ['gluten', 'huevos']], ['huevo', ['huevos']], ['panceta', []], ['parmesano', ['leche']], ['pimienta', []]], []],
  [['huevos rotos', 'huevos estrellados'], 'Huevos rotos', 'Patatas fritas con huevos y jamón.', [['patata', []], ['huevo', ['huevos']], ['jamón serrano', []], ['aceite de oliva', []]], []],
  [['padron'], 'Pimientos de Padrón', 'Pimientos fritos con sal gorda.', [['pimientos de Padrón', []], ['aceite de oliva', []], ['sal gorda', []]], []],
  [['jamon'], 'Jamón ibérico', 'Jamón ibérico cortado a cuchillo.', [['jamón ibérico', []]], []],
  [['queso'], 'Tabla de quesos', 'Selección de quesos con frutos secos.', [['quesos variados', ['leche']], ['nueces', ['frutos_cascara']], ['membrillo', []], ['pan', ['gluten']]], []],
  [['merluza'], 'Merluza', 'Merluza a la plancha con guarnición.', [['merluza', ['pescado']], ['aceite de oliva', []], ['ajo', []], ['perejil', []], ['limón', []]], ['crustaceos', 'moluscos']],
  [['bacalao'], 'Bacalao', 'Bacalao al pil pil.', [['bacalao', ['pescado']], ['ajo', []], ['guindilla', []], ['aceite de oliva', []]], []],
  [['boqueron', 'anchoa'], 'Boquerones en vinagre', 'Boquerones marinados en vinagre con ajo y perejil.', [['boquerones', ['pescado']], ['vinagre de vino', ['sulfitos']], ['ajo', []], ['perejil', []], ['aceite de oliva', []]], []],
  [['salmon'], 'Salmón', 'Salmón a la plancha.', [['salmón', ['pescado']], ['aceite de oliva', []], ['limón', []]], []],
  [['mejillon', 'tigres'], 'Mejillones', 'Mejillones al vapor con limón.', [['mejillones', ['moluscos']], ['vino blanco', ['sulfitos']], ['limón', []], ['laurel', []]], ['crustaceos']],
  [['sepia', 'chipiron', 'chopito'], 'Sepia a la plancha', 'Sepia a la plancha con ajo y perejil.', [['sepia', ['moluscos']], ['ajo', []], ['perejil', []], ['aceite de oliva', []]], ['crustaceos']],
  [['entrecot', 'chuleton', 'solomillo', 'ternera'], 'Carne a la brasa', 'Carne de ternera a la brasa con patatas.', [['carne de ternera', []], ['patatas fritas', []], ['sal gorda', []], ['aceite de oliva', []]], []],
  [['ternasco'], 'Ternasco de Aragón', 'Ternasco asado con patatas a lo pobre.', [['ternasco de Aragón', []], ['patata', []], ['cebolla', []], ['ajo', []], ['vino blanco', ['sulfitos']], ['aceite de oliva', []]], []],
  [['borraja'], 'Borrajas con patata', 'Borrajas de Aragón con patata y ajo.', [['borraja', []], ['patata', []], ['ajo', []], ['aceite de oliva', []]], []],
  [['migas'], 'Migas', 'Migas de pan con chorizo y uvas.', [['pan del día anterior', ['gluten']], ['chorizo', []], ['panceta', []], ['ajo', []], ['uvas', []]], ['soja', 'leche']],
  [['pollo'], 'Pollo asado', 'Pollo asado con limón y patatas.', [['pollo', []], ['limón', []], ['ajo', []], ['patata', []], ['tomillo', []], ['aceite de oliva', []]], []],
  [['albondiga'], 'Albóndigas en salsa', 'Albóndigas de carne en salsa de tomate.', [['carne picada', []], ['pan rallado', ['gluten']], ['huevo', ['huevos']], ['ajo', []], ['tomate', []], ['vino blanco', ['sulfitos']]], ['leche']],
  [['lenteja'], 'Lentejas', 'Lentejas estofadas con chorizo.', [['lentejas', []], ['chorizo', []], ['zanahoria', []], ['cebolla', []], ['pimentón', []]], ['apio']],
  [['fabada'], 'Fabada', 'Fabes con compango.', [['alubias', []], ['chorizo', []], ['morcilla', []], ['panceta', []], ['azafrán', []]], []],
  [['hummus'], 'Hummus', 'Crema de garbanzo y sésamo con verduras.', [['garbanzos', []], ['tahini', ['sesamo']], ['limón', []], ['ajo', []], ['aceite de oliva', []]], ['gluten']],
  [['nachos'], 'Nachos', 'Nachos con queso fundido y guacamole.', [['totopos de maíz', []], ['queso fundido', ['leche']], ['guacamole', []], ['pico de gallo', []], ['nata agria', ['leche']]], ['gluten']],
  [['tarta queso', 'cheesecake'], 'Tarta de queso', 'Tarta de queso cremosa.', [['queso crema', ['leche']], ['nata', ['leche']], ['huevo', ['huevos']], ['azúcar', []], ['harina de trigo', ['gluten']]], ['frutos_cascara']],
  [['flan'], 'Flan', 'Flan de huevo con caramelo.', [['huevo', ['huevos']], ['leche', ['leche']], ['azúcar', []], ['caramelo', []]], []],
  [['natillas'], 'Natillas', 'Natillas caseras con galleta.', [['leche', ['leche']], ['yema de huevo', ['huevos']], ['azúcar', []], ['canela', []], ['galleta', ['gluten']]], []],
  [['arroz con leche'], 'Arroz con leche', 'Arroz con leche y canela.', [['arroz', []], ['leche', ['leche']], ['azúcar', []], ['canela', []], ['limón', []]], []],
  [['crema catalana'], 'Crema catalana', 'Crema con azúcar quemado.', [['leche', ['leche']], ['yema de huevo', ['huevos']], ['azúcar', []], ['maicena', []]], []],
  [['brownie'], 'Brownie', 'Brownie de chocolate con nueces.', [['chocolate', ['leche', 'soja']], ['mantequilla', ['leche']], ['huevo', ['huevos']], ['harina de trigo', ['gluten']], ['nueces', ['frutos_cascara']]], ['cacahuetes']],
  [['churro'], 'Churros con chocolate', 'Churros recién hechos con chocolate a la taza.', [['harina de trigo', ['gluten']], ['aceite', []], ['chocolate a la taza', ['leche', 'soja']]], []],
  [['fruta'], 'Fruta de temporada', 'Fruta fresca cortada.', [['fruta de temporada', []]], []],
  [['cerveza', 'cana'], 'Caña de cerveza', 'Cerveza de barril.', [['cerveza (malta de cebada)', ['gluten']]], []],
  [['vino'], 'Copa de vino', 'Vino por copas.', [['vino', ['sulfitos']]], []],
];

const palabras = (texto) => normalizar(texto).match(/[\p{L}\p{N}]+/gu) ?? [];
// «croquetas» encaja con «croqueta», «gambas» con «gamba».
const contiene = (nombre, clave) => {
  const delNombre = palabras(nombre);
  return palabras(clave).every((p) => delNombre.some((n) => n === p || n.startsWith(p)));
};

/** Receta del recetario que mejor encaja con el nombre (la de la clave más larga), o null. */
export function buscarReceta(nombre) {
  if (typeof nombre !== 'string' || !nombre.trim()) return null;
  let mejor = null;
  for (const [claves, nombreReceta, descripcion, ingredientes, trazas] of RECETAS) {
    for (const clave of claves) {
      const largo = palabras(clave).length;
      if (contiene(nombre, clave) && (!mejor || largo > mejor.largo)) {
        mejor = { largo, nombre: nombreReceta, descripcion, ingredientes, trazas };
      }
    }
  }
  if (!mejor) return null;
  return {
    plato_detectado: mejor.nombre,
    descripcion: mejor.descripcion,
    ingredientes: mejor.ingredientes.map(([n, alergenos]) => ({ nombre: n, alergenos: [...alergenos] })),
    trazas: [...mejor.trazas],
  };
}
