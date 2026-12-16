// Etapa 5: hash de contraseñas y claves de cocina con scrypt (plan, sección 5).
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const LONGITUD = 64;

/** Devuelve "sal:hash" en hexadecimal. */
export function hashear(texto) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(texto, sal, LONGITUD).toString('hex')}`;
}

/** Compara en tiempo constante. Un hash nulo o mal formado nunca coincide. */
export function coincide(texto, guardado) {
  const [sal, hash] = String(guardado ?? '').split(':');
  if (!sal || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  if (esperado.length !== LONGITUD) return false;
  return timingSafeEqual(scryptSync(texto, Buffer.from(sal, 'hex'), LONGITUD), esperado);
}

// En producción, sin un valor de 12 caracteres o más el servidor no arranca; en local, vale el de por defecto.
function secreto(nombre, porDefecto) {
  const valor = process.env[nombre];
  if (process.env.NODE_ENV !== 'production') return valor || porDefecto;
  if (!valor || valor.length < 12) throw new Error(`${nombre} es obligatoria y de 12 caracteres o más.`);
  return valor;
}

/** Clave de cocina del restaurante demo. */
export const clavePersonal = () => secreto('CLAVE_PERSONAL', 'cocina-local');

/** Contraseña del dueño de la demo. Nunca igual a la de cocina: quien la tenga no debe ver los márgenes. */
export function contrasenaDemo() {
  const contrasena = secreto('CONTRASENA_DEMO', 'demo-local-123');
  if (contrasena === clavePersonal()) throw new Error('CONTRASENA_DEMO no puede ser igual a CLAVE_PERSONAL.');
  return contrasena;
}
