// 6.4: asistente de alérgenos. La IA solo entiende; las respuestas son plantillas del código.
import { CODIGOS, NOMBRE } from './alergenos.js';
import { leerPlatos } from './db.js';
import { avisoDePlato } from './decidir.js';
import { extraerConIA, responderConIA } from './asistenteIA.js';
import { menuPublico } from './menuDia.js';
import { buscarAlergenos, encaja, normalizar, trocear } from './notas.js';

const NO_CONSTA = 'No consta, pregunta en cocina.';
const CONFIRMA = 'Confírmalo con el personal.';

// El plato del alias más largo y las posiciones que ocupa su nombre.
function buscarPlato(tokens, platos) {
  const alias = platos
    .flatMap((plato) => plato.alias.map((a) => ({ plato, texto: normalizar(a) })))
    .sort((a, b) => b.texto.length - a.texto.length);
  for (const { plato, texto } of alias) {
    const secuencia = texto.split(' ');
    const i = tokens.findIndex((_, pos) => encaja(tokens, pos, secuencia));
    if (i >= 0) return { plato, desde: i, hasta: i + secuencia.length };
  }
  return null;
}

function tokensSinNombre(tokens, plato) {
  const hallado = buscarPlato(tokens, [plato]);
  return hallado ? tokens.filter((_, i) => i < hallado.desde || i >= hallado.hasta) : tokens;
}

const alergenosDe = (plato) => CODIGOS.filter((c) => plato.ingredientes.some((i) => i.alergenos.includes(c)));
const nombres = (codigos) => codigos.map((c) => NOMBRE[c]).join(', ');

function textoFicha(plato) {
  const lleva = alergenosDe(plato);
  const frases = [`${plato.nombre}.`];
  if (lleva.length) frases.push(`La ficha indica: ${nombres(lleva)}.`);
  else if (!plato.trazas.length) frases.push('La ficha no indica ninguno de los 14 alérgenos.');
  if (plato.trazas.length) frases.push(`Posibles trazas: ${nombres(plato.trazas)}.`);
  return [...frases, CONFIRMA].join(' ');
}

function textoAlergenos(plato, alergenos) {
  const frases = alergenos.map((a) => avisoDePlato(plato, a)?.mensaje ?? `La ficha no indica ${NOMBRE[a]}.`);
  return [`${plato.nombre}.`, ...frases, CONFIRMA].join(' ');
}

function textoLista(platos, alergenos) {
  const revisados = platos.filter((p) => p.ficha_revisada);
  const enumerar = (lista) => lista.map((p) => p.nombre).join(', ');
  const frases = alergenos.flatMap((a) => {
    const con = revisados.filter((p) => alergenosDe(p).includes(a));
    const trazas = revisados.filter((p) => !con.includes(p) && p.trazas.includes(a));
    return [
      con.length ? `La ficha indica ${NOMBRE[a]}: ${enumerar(con)}.` : `La ficha no indica ${NOMBRE[a]} como ingrediente.`,
      ...(trazas.length ? [`Posibles trazas: ${enumerar(trazas)}.`] : []),
    ];
  });
  const sinRevisar = platos.filter((p) => !p.ficha_revisada);
  if (sinRevisar.length) frases.push(`No consta: ${enumerar(sinRevisar)}.`);
  return [...frases, CONFIRMA].join(' ');
}

// "Soy intolerante a la lactosa", "¿Qué platos no llevan gluten?": platos cuya ficha NO indica el alérgeno
// (ni como ingrediente ni como trazas). Las trazas y los platos sin revisar van aparte.
function textoEvitar(platos, alergenos) {
  const revisados = platos.filter((p) => p.ficha_revisada);
  const enumerar = (lista) => lista.map((p) => p.nombre).join(', ');
  const frases = alergenos.flatMap((a) => {
    const sin = revisados.filter((p) => !alergenosDe(p).includes(a) && !p.trazas.includes(a));
    const trazas = revisados.filter((p) => !alergenosDe(p).includes(a) && p.trazas.includes(a));
    return [
      sin.length ? `La ficha no indica ${NOMBRE[a]} en: ${enumerar(sin)}.` : `La ficha indica ${NOMBRE[a]} en todos los platos revisados.`,
      ...(trazas.length ? [`Posibles trazas de ${NOMBRE[a]}: ${enumerar(trazas)}.`] : []),
    ];
  });
  const sinRevisar = platos.filter((p) => !p.ficha_revisada);
  if (sinRevisar.length) frases.push(`No consta: ${enumerar(sinRevisar)}.`);
  return [...frases, CONFIRMA].join(' ');
}

// Platos que el dueño ha marcado como veganos o vegetarianos.
function textoDieta(platos, etiqueta) {
  const marcados = platos.filter((p) => p.ficha_revisada && (etiqueta === 'vegano' ? p.vegano : p.vegetariano));
  const plural = etiqueta === 'vegano' ? 'veganos' : 'vegetarianos';
  if (!marcados.length) return `No hay platos marcados como ${plural}. ${CONFIRMA}`;
  return `Platos marcados como ${plural}: ${marcados.map((p) => p.nombre).join(', ')}. `
    + `Solo señalamos los que el restaurante ha marcado así; si un plato no lo indica, pregunta al personal. ${CONFIRMA}`;
}

export async function responder({ pregunta, plato_id = null, sin_ia = false, restauranteId, idiomaPreferido = null }) {
  const platos = leerPlatos(restauranteId);
  const tokens = trocear(pregunta);
  const texto = normalizar(pregunta);
  const hallado = buscarPlato(tokens, platos);

  // El nombre del plato se quita antes de buscar alérgenos ("tarta de queso" no es preguntar por leche).
  let plato = hallado?.plato ?? platos.find((p) => p.id === plato_id) ?? null;
  let sinNombre = hallado
    ? tokens.filter((_, i) => i < hallado.desde || i >= hallado.hasta)
    : (plato ? tokensSinNombre(tokens, plato) : tokens);
  let activos = new Set(buscarAlergenos(sinNombre).encontrados.map((e) => e.alergeno));

  const pideLista = /\bque platos\b|\bcarta\b|\b(?:what|which)\s+(?:dishes|plates|options|food)\b/.test(texto);
  // Preguntas del tipo "sin lactosa", "no llevan gluten", "soy intolerante/celíaco/alérgico", "¿qué puedo comer?",
  // y sus equivalentes en inglés ("without milk", "intolerant", "allergic", "what can I eat").
  const pideSin = /\b(?:sin|no llevan?|no tienen?|no contienen?|no indican?|intoleran\w*|celiac\w*|alergi\w*|alergic\w*|puedo comer|puedo tomar|que como|without|not contain\w*|don'?t contain|doesn'?t contain|intolerant\w*|allergic|allergy|coeliac|can i (?:eat|have))\b/.test(texto);
  const etiquetaDieta = /\b(?:vegan[oa]s?|vegan)\b/.test(texto) ? 'vegano' : /\b(?:vegetarian[oa]s?|vegetarian)\b/.test(texto) ? 'vegetariano' : null;
  let modo = 'diccionario';

  // Si la ficha del plato ya se sabe sin revisar, la respuesta es no_consta pase lo que pase.
  const ia = sin_ia || (plato && !plato.ficha_revisada) ? null : await extraerConIA({ pregunta, platos });
  if (ia) {
    modo = 'ia';
    for (const a of ia.alergenos) activos.add(a);
    if (!plato && !pideLista && ia.plato_id !== null) {
      const candidato = platos.find((p) => p.id === ia.plato_id) ?? null;
      if (candidato) {
        plato = candidato;
        sinNombre = tokensSinNombre(tokens, plato);
        activos = new Set(buscarAlergenos(sinNombre).encontrados.map((e) => e.alergeno));
        for (const a of ia.alergenos) activos.add(a);
      }
    }
  }

  const alergenos = CODIGOS.filter((c) => activos.has(c));
  const contestar = (tipo, respuesta) => ({ tipo, respuesta, plato_id: plato?.id ?? null, alergenos, modo });

  if (plato && !plato.ficha_revisada) return contestar('no_consta', NO_CONSTA);
  if (plato && alergenos.length) return contestar('alergenos', textoAlergenos(plato, alergenos));
  if (plato && /alergen|ingrediente|\bque (lleva|contiene|tiene)/.test(texto)) return contestar('ficha', textoFicha(plato));
  if (!plato && alergenos.length) {
    if (pideSin) return contestar('lista_sin', textoEvitar(platos, alergenos));
    if (pideLista) return contestar('lista', textoLista(platos, alergenos));
  }
  if (!plato && !alergenos.length && etiquetaDieta) {
    return { ...contestar('dieta', textoDieta(platos, etiquetaDieta)), dieta: etiquetaDieta };
  }

  // Pregunta general de la carta (precio, recomendación, dieta, menú…): la IA redacta con los datos del menú.
  // Solo si la IA está disponible y la pregunta no implica alérgenos (esos siempre los decide el código).
  if (ia && !alergenos.length) {
    const libre = await responderConIA({ pregunta, platos, menu: menuPublico(restauranteId), idiomaPreferido });
    if (libre) return contestar('libre', libre);
  }
  return contestar('no_consta', NO_CONSTA);
}
