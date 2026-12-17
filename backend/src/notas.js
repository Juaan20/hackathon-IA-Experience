// 6.1: lee la nota de un plato sin IA.
import { CODIGOS, DICCIONARIO, PALABRAS_ALERGIA, FRASES_ALERGIA } from './alergenos.js';

// Minúsculas y sin tildes, carácter a carácter, para conservar las posiciones.
export function normalizar(texto) {
  return texto.normalize('NFC').replace(/./gsu, (c) => {
    const plano = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    return plano.length === c.length ? plano : c;
  });
}

export function trocear(texto) {
  const plano = normalizar(texto);
  let anterior = 0;
  return [...plano.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => {
    const palabra = {
      texto: m[0],
      inicio: m.index,
      fin: m.index + m[0].length,
      trasPuntuacion: /\S/.test(plano.slice(anterior, m.index)),
    };
    anterior = palabra.fin;
    return palabra;
  });
}

const conPlural = (token, palabra) => token === palabra || token === `${palabra}s` || token === `${palabra}es`;
const exacta = (token, palabra) => token === palabra;

// ¿Empieza en la posición i la secuencia de palabras, sin signos de puntuación en medio?
export function encaja(tokens, i, secuencia, igual = conPlural) {
  return secuencia.every((palabra, j) => {
    const t = tokens[i + j];
    return t !== undefined && (j === 0 || !t.trasPuntuacion) && igual(t.texto, palabra);
  });
}

// El diccionario no cambia: se trocea una sola vez, no en cada nota.
const SECUENCIAS = Object.fromEntries(CODIGOS.map((a) => [a, DICCIONARIO[a].map((entrada) => entrada.split(' '))]));

// Primera aparición de cada alérgeno, en el orden del anexo II, y las posiciones usadas.
export function buscarAlergenos(tokens) {
  const usadas = new Set();
  const encontrados = [];
  for (const alergeno of CODIGOS) {
    const secuencias = SECUENCIAS[alergeno];
    let primero = null;
    for (let i = 0; i < tokens.length; i++) {
      for (const secuencia of secuencias) {
        if (!encaja(tokens, i, secuencia)) continue;
        for (let j = 0; j < secuencia.length; j++) usadas.add(i + j);
        primero ??= { alergeno, inicio: tokens[i].inicio, fin: tokens[i + secuencia.length - 1].fin };
      }
    }
    if (primero) encontrados.push(primero);
  }
  return { encontrados, usadas };
}

function buscarPalabrasAlergia(tokens) {
  const usadas = new Set();
  tokens.forEach((t, i) => {
    if (PALABRAS_ALERGIA.some((raiz) => t.texto.startsWith(raiz))) usadas.add(i);
    for (const frase of FRASES_ALERGIA) {
      if (encaja(tokens, i, frase, exacta)) frase.forEach((_, j) => usadas.add(i + j));
    }
  });
  return usadas;
}

const FIN_DE_MODIFICACION = new Set(
  'ni y e pero porque que con extra es soy somos tiene tengo por para mi no nunca tampoco'.split(' '),
);
const PUNTOS = [['poco', 'hecho'], ['muy', 'hecho'], ['al', 'punto']];

function buscarModificaciones(tokens, original, alergia) {
  const usadas = new Set();
  const modificaciones = [];
  const literal = (desde, hasta) => original.slice(tokens[desde].inicio, tokens[hasta].fin).toLowerCase();

  tokens.forEach((t, i) => {
    for (const punto of PUNTOS) {
      if (!encaja(tokens, i, punto, exacta)) continue;
      punto.forEach((_, j) => usadas.add(i + j));
      modificaciones.push(punto.join(' '));
    }

    let prefijo;
    let desde = i + 1;
    if (t.texto === 'sin' || t.texto === 'ni') prefijo = 'sin';
    else if (t.texto === 'extra') {
      prefijo = 'extra de';
      if (tokens[i + 1]?.texto === 'de') desde = i + 2;
    } else return;

    let hasta = desde;
    while (
      tokens[hasta] &&
      !tokens[hasta].trasPuntuacion &&
      !alergia.has(hasta) &&
      !FIN_DE_MODIFICACION.has(tokens[hasta].texto)
    ) hasta++;
    if (hasta === desde) return;

    for (let j = i; j < hasta; j++) usadas.add(j);
    modificaciones.push(`${prefijo} ${literal(desde, hasta - 1)}`);
  });

  return { modificaciones: [...new Set(modificaciones)], usadas };
}

const IGNORADAS = new Set(
  ('a al la el los las un una de del y e es soy somos tiene tengo tenemos mi por favor gracias que con muy pero ' +
    'porque para me le nos hay tambien hijo hija marido mujer madre padre novio novia pareja nino nina amigo ' +
    'amiga hermano hermana abuelo abuela').split(' '),
);

export function analizarNota(nota) {
  const original = nota.normalize('NFC');
  const tokens = trocear(original);
  const alergia = buscarPalabrasAlergia(tokens);
  const { encontrados, usadas: deAlergenos } = buscarAlergenos(tokens);
  const { modificaciones, usadas: deModificaciones } = buscarModificaciones(tokens, original, alergia);

  const resto = tokens
    .filter((t, i) => !alergia.has(i) && !deAlergenos.has(i) && !deModificaciones.has(i) && !IGNORADAS.has(t.texto))
    .map((t) => original.slice(t.inicio, t.fin).toLowerCase());

  return {
    modificaciones,
    detecciones: encontrados.map(({ alergeno, inicio, fin }) => ({
      alergeno,
      origen: 'diccionario',
      texto: original.slice(inicio, fin),
      inicio,
      fin,
      corregida: false,
    })),
    sin_entender: resto.length ? resto.join(' ') : null,
    tiene_alergia: alergia.size > 0,
  };
}
