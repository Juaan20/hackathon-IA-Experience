// Etapa 7 (plan 14, F38): propuesta de ingredientes para un plato nuevo, a partir de su foto y/o su nombre.
// Orden: IA (con visión si hay foto) → recetario → nada. La IA solo PROPONE: los alérgenos de cada ingrediente
// se completan con el diccionario determinista (solo añade) y la ficha queda sin revisar hasta que el dueño la marque.
import { CODIGOS } from './alergenos.js';
import { cuerpoObjeto, datosNoValidos } from './app.js';
import { leerDataUrl } from './fotos.js';
import { pedirJson } from './ia.js';
import { buscarAlergenos, trocear } from './notas.js';
import { buscarReceta } from './recetario.js';

const MAX_INGREDIENTES = 12;

const SISTEMA = `Eres un jefe de cocina español que ayuda a rellenar la ficha de un plato nuevo de la carta.
Te dan el nombre que le pone el restaurante y, a veces, una foto. Identifica el plato y propone SOLO los ingredientes
que lleva de verdad en una receta habitual en España, en español, de lo más importante a lo menos.
Normalmente son entre 3 y 10. No rellenes la lista: nada de guarniciones, especias o ingredientes que no sean típicos
de ese plato (si dudas de si lo lleva, no lo pongas). Sal, aceite y agua solo si son importantes en el plato.
Para cada ingrediente indica los alérgenos del anexo II que contiene, usando SOLO estos códigos: ${CODIGOS.join(', ')}.
Fíjate en los alérgenos ocultos de los ingredientes compuestos: salsa de soja = soja y gluten (lleva trigo);
miso = soja; kimchi = suele llevar salsa de pescado y gambitas (pescado y crustáceos); salsa Worcestershire = pescado;
pesto = frutos de cáscara y leche; mayonesa y alioli = huevos; rebozado, empanado y pan rallado = gluten (y huevo si lo lleva);
bechamel = gluten y leche; caldo de pescado = pescado; chocolate = leche y, a menudo, soja.
En "trazas" pon los alérgenos que es razonable que aparezcan por contaminación cruzada en una cocina normal (puede ir vacío).
"descripcion" es una frase corta para la carta (máximo 120 caracteres). "plato" es el nombre del plato que reconoces.
Si la foto no es comida o no sabes qué es, devuelve "plato": "" e "ingredientes": [].
Responde SOLO con un objeto JSON: {"plato": string, "descripcion": string, "ingredientes": [{"nombre": string, "alergenos": [código]}], "trazas": [código]}.`;

const ESQUEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['plato', 'descripcion', 'ingredientes', 'trazas'],
  properties: {
    plato: { type: 'string' },
    descripcion: { type: 'string' },
    ingredientes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['nombre', 'alergenos'],
        properties: { nombre: { type: 'string' }, alergenos: { type: 'array', items: { type: 'string', enum: CODIGOS } } },
      },
    },
    trazas: { type: 'array', items: { type: 'string', enum: CODIGOS } },
  },
};

const codigos = (lista) => (Array.isArray(lista) ? CODIGOS.filter((c) => lista.includes(c)) : []);
const texto = (valor, max) => (typeof valor === 'string' ? valor.trim().slice(0, max) : '');

// Lo que el diccionario de 6.1 reconoce en el nombre del ingrediente se añade a lo propuesto (nunca se quita nada).
function completarAlergenos(ingrediente) {
  const delDiccionario = buscarAlergenos(trocear(ingrediente.nombre)).encontrados.map((e) => e.alergeno);
  return { nombre: ingrediente.nombre, alergenos: CODIGOS.filter((c) => ingrediente.alergenos.includes(c) || delDiccionario.includes(c)) };
}

// Limpia la respuesta de la IA: solo ingredientes con nombre válido, códigos conocidos y sin repetir.
function limpiarIA(respuesta) {
  if (!respuesta || !Array.isArray(respuesta.ingredientes)) return null;
  const vistos = new Set();
  const ingredientes = [];
  for (const i of respuesta.ingredientes) {
    const nombre = texto(i?.nombre, 60);
    if (!nombre || vistos.has(nombre.toLowerCase())) continue;
    vistos.add(nombre.toLowerCase());
    ingredientes.push({ nombre, alergenos: codigos(i.alergenos) });
    if (ingredientes.length === MAX_INGREDIENTES) break;
  }
  return { plato: texto(respuesta.plato, 60), descripcion: texto(respuesta.descripcion, 200), ingredientes, trazas: codigos(respuesta.trazas) };
}

const resultado = (modo, datos) => ({
  modo,
  plato_detectado: datos?.plato_detectado || null,
  descripcion: datos?.descripcion ?? '',
  ingredientes: (datos?.ingredientes ?? []).map(completarAlergenos),
  trazas: datos?.trazas ?? [],
});

/** Propuesta para la ficha de un plato. `usarIA`: hay clave y no se ha pasado el límite de llamadas. */
export async function sugerirPlato(cuerpo, { usarIA = false } = {}) {
  const { nombre: nombreBruto, imagen: imagenBruta } = cuerpoObjeto(cuerpo);
  if (nombreBruto !== undefined && nombreBruto !== null && (typeof nombreBruto !== 'string' || nombreBruto.length > 60)) {
    throw datosNoValidos('El nombre admite hasta 60 caracteres.');
  }
  const nombre = (nombreBruto ?? '').trim();
  const imagen = imagenBruta ? leerDataUrl(imagenBruta).dataUrl : null;
  if (!nombre && !imagen) throw datosNoValidos('Escribe el nombre del plato o añade una foto.');

  if (usarIA) {
    const usuario = JSON.stringify({ nombre_en_la_carta: nombre || null, hay_foto: Boolean(imagen) });
    const ia = limpiarIA(await pedirJson({ sistema: SISTEMA, usuario, esquema: ESQUEMA, imagen }));
    if (ia?.ingredientes.length) {
      return resultado('ia', { plato_detectado: ia.plato || nombre, descripcion: ia.descripcion, ingredientes: ia.ingredientes, trazas: ia.trazas });
    }
    // La IA reconoce el plato pero no da ingredientes: el recetario los busca por ese nombre.
    if (ia?.plato) {
      const receta = buscarReceta(ia.plato);
      if (receta) return resultado('recetario', receta);
    }
  }

  const receta = buscarReceta(nombre);
  return receta ? resultado('recetario', receta) : resultado('ninguno', null);
}
