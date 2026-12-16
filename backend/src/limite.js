// Límite de llamadas a la IA por IP, en ventana fija de 60 s.
// Si devuelve false, la ruta responde igual pero sin IA (modo diccionario).
// Detrás de un proxy (Railway/Render), app.js debe hacer app.set('trust proxy', 1) para que req.ip sea la real.

const VENTANA_MS = 60_000;

/**
 * Límite por IP en ventana fija de 60 s. `maximo` se lee en cada llamada; 0 o menos lo desactiva.
 * shortcut: Map en memoria que no se purga ni se comparte entre procesos; vale para la demo, usar un almacén con caducidad si hubiera tráfico real.
 */
export function crearLimite(maximo) {
  const ventanas = new Map();
  return (req) => {
    const max = maximo();
    if (max <= 0) return true;

    const ip = req.ip || 'sin-ip';
    const ahora = Date.now();
    let ventana = ventanas.get(ip);
    if (!ventana || ahora - ventana.inicio >= VENTANA_MS) {
      ventana = { inicio: ahora, cuenta: 0 };
      ventanas.set(ip, ventana);
    }
    if (ventana.cuenta >= max) return false;
    ventana.cuenta += 1;
    return true;
  };
}

function maximoIA() {
  const n = Number(process.env.LIMITE_IA_POR_MINUTO);
  return process.env.LIMITE_IA_POR_MINUTO?.trim() && Number.isFinite(n) ? n : 8;
}

export const permitirIA = crearLimite(maximoIA);
