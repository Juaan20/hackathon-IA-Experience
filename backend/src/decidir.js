// 6.2: el código, y solo el código, decide los avisos.
import { CODIGOS, NOMBRE } from './alergenos.js';

export function activosDe(marcados, lineas) {
  const activos = new Set(marcados);
  for (const linea of lineas) {
    for (const d of linea.detecciones) if (!d.corregida) activos.add(d.alergeno);
  }
  return CODIGOS.filter((c) => activos.has(c));
}

const mayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

export function avisoDePlato(plato, alergeno) {
  const nombre = NOMBRE[alergeno];
  const ingredientes = plato.ingredientes.filter((i) => i.alergenos.includes(alergeno)).map((i) => i.nombre);
  if (ingredientes.length) {
    return { tipo: 'ingrediente', alergeno, ingredientes, mensaje: `La ficha indica ${nombre}: ${ingredientes.join(', ')}.` };
  }
  if (plato.trazas.includes(alergeno)) {
    return { tipo: 'trazas', alergeno, ingredientes: [], mensaje: `La ficha indica posibles trazas de ${nombre}.` };
  }
  if (!plato.ficha_revisada) {
    return { tipo: 'no_consta', alergeno, ingredientes: [], mensaje: `${mayuscula(nombre)}: no consta, pregunta en cocina.` };
  }
  return null;
}

const NEGACIONES = new Set(['no', 'nunca', 'tampoco']);

function sinIdentificar(linea) {
  if (!linea.tiene_alergia) return false;
  if (!linea.detecciones.length) return true;
  const resto = (linea.sin_entender ?? '').toLowerCase().split(/[\s;,.]+/).filter(Boolean);
  return resto.some((palabra) => !NEGACIONES.has(palabra));
}

// lineas: [{ plato, detecciones, sin_entender, tiene_alergia }]
export function decidir(marcados, lineas) {
  const activos = activosDe(marcados, lineas);
  const avisos = lineas.map((linea) => {
    const lista = activos.map((a) => avisoDePlato(linea.plato, a)).filter(Boolean);
    if (sinIdentificar(linea)) {
      lista.push({
        tipo: 'alergia_sin_identificar',
        alergeno: null,
        ingredientes: [],
        mensaje: 'No hemos identificado toda la alergia de la nota. Avisa al personal.',
      });
    }
    return lista;
  });
  return { activos, avisos, requiere_aviso: avisos.some((a) => a.length > 0) };
}

export const necesitaRevisar = (linea) => Boolean(linea.sin_entender) || linea.detecciones.some((d) => d.corregida);
