// Configuración del envío real de correos del dueño (opcional).
// Sin CORREO_API_KEY ni un CORREO_REMITENTE con email, el envío no existe: quedan Gmail y mailto.
const PROVEEDORES = ['brevo', 'resend'];

export function leerConfigCorreo() {
  const apiKey = (process.env.CORREO_API_KEY ?? '').trim();
  const remitente = (process.env.CORREO_REMITENTE ?? '').trim();
  if (!apiKey || !remitente.includes('@')) return null;
  const elegido = (process.env.CORREO_PROVEEDOR ?? '').trim().toLowerCase();
  // Resend usa claves que empiezan por «re_»; Brevo, por «xkeysib-». Si no se indica, se deduce de la clave.
  const proveedor = elegido || (apiKey.startsWith('re_') ? 'resend' : 'brevo');
  if (!PROVEEDORES.includes(proveedor)) return null;
  return { proveedor, apiKey, remitente };
}

export const correoConfigurado = () => leerConfigCorreo() !== null;
