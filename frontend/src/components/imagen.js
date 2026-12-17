// Etapa 7 (F37): una imagen de plato es foto si viene de la API o es una data URL recién elegida.
export const esFoto = (imagen) => typeof imagen === 'string' && (imagen.startsWith('/api/') || imagen.startsWith('data:'))
