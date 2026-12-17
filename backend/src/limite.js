// Límites por IP en ventana fija de 60 s (IA, login, pedidos, llamadas y contraseña de cocina).
// Detrás de un proxy (Railway/Render), app.js hace app.set('trust proxy', 1) para que req.ip sea la real.

const VENTANA_MS = 60_000;
const PURGAR_CADA_MS = 60_000;
const MAXIMO_CLAVES = 50_000;

// Mapa por IP que se purga cada minuto y tiene tope: sin esto, muchas IP inventadas lo harían crecer sin fin (etapa 8).
// Si se llena antes de purgar (ataque), se vacía entero: en el peor caso alguien recupera sus intentos antes de tiempo.
function crearVentanas() {
  const ventanas = new Map();
  let purgado = Date.now();
  return (ip, ahora) => {
    if (ahora - purgado >= PURGAR_CADA_MS) {
      for (const [clave, v] of ventanas) if (ahora - v.inicio >= VENTANA_MS) ventanas.delete(clave);
      purgado = ahora;
    }
    if (ventanas.size >= MAXIMO_CLAVES && !ventanas.has(ip)) ventanas.clear();
    let ventana = ventanas.get(ip);
    if (!ventana || ahora - ventana.inicio >= VENTANA_MS) {
      ventana = { inicio: ahora, cuenta: 0 };
      ventanas.set(ip, ventana);
    }
    return ventana;
  };
}

/**
 * Límite por IP (o por la clave que se dé): cada llamada cuenta. `maximo` se lee en cada llamada; 0 o menos lo desactiva.
 */
export function crearLimite(maximo, claveDe = (req) => req.ip || 'sin-ip') {
  const ventanaDe = crearVentanas();
  return (req) => {
    const max = maximo();
    if (max <= 0) return true;
    const ventana = ventanaDe(claveDe(req), Date.now());
    if (ventana.cuenta >= max) return false;
    ventana.cuenta += 1;
    return true;
  };
}

/** Límite de fallos por IP (contraseña de cocina): solo cuentan los intentos fallidos. 0 o menos lo desactiva. */
export function crearLimiteFallos(maximo) {
  const ventanaDe = crearVentanas();
  return {
    bloqueado: (req) => maximo() > 0 && ventanaDe(req.ip || 'sin-ip', Date.now()).cuenta >= maximo(),
    fallo: (req) => {
      ventanaDe(req.ip || 'sin-ip', Date.now()).cuenta += 1;
    },
  };
}

const numeroDe = (variable, porDefecto) => {
  const n = Number(process.env[variable]);
  return process.env[variable]?.trim() && Number.isFinite(n) ? n : porDefecto;
};

export const permitirIA = crearLimite(() => numeroDe('LIMITE_IA_POR_MINUTO', 8));
// Etapa 8 (plan 15): rutas públicas de la mesa y contraseña de cocina.
export const permitirPedido = crearLimite(() => numeroDe('LIMITE_PEDIDOS_POR_MINUTO', 30));
export const permitirLlamada = crearLimite(() => numeroDe('LIMITE_LLAMADAS_POR_MINUTO', 10));
export const fallosClave = crearLimiteFallos(() => numeroDe('LIMITE_FALLOS_CLAVE_POR_MINUTO', 10));
// Envío real de correos del dueño: como mucho 5 por minuto e IP (se puede cambiar con LIMITE_CORREOS_POR_MINUTO).
export const permitirCorreo = crearLimite(() => numeroDe('LIMITE_CORREOS_POR_MINUTO', 5));
