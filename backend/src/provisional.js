// shortcut: copia mínima de lo que traerá la etapa 1 (CODIGOS de alergenos.js y normalizar de notas.js);
// cuando existan, borrar este archivo e importar de allí en chat.js, notasIA.js y asistenteIA.js.

// Los 14 códigos en el orden del anexo II.
export const CODIGOS = [
  'gluten', 'crustaceos', 'huevos', 'pescado', 'cacahuetes', 'soja', 'leche',
  'frutos_cascara', 'apio', 'mostaza', 'sesamo', 'sulfitos', 'altramuces', 'moluscos',
];

// Minúsculas y sin tildes ("ñ" pasa a "n"), conservando la longitud.
export function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC').toLowerCase();
}
