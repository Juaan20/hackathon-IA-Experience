// Configuración del envío real de correos del dueño (opcional).
// Sin CORREO_API_KEY el envío no existe: quedan Gmail y mailto. El remitente es siempre el email del dueño
// que ha iniciado sesión (ese email tiene que estar verificado como remitente en el proveedor).
const PROVEEDORES = ['brevo', 'resend'];

export function leerConfigCorreo() {
  const apiKey = (process.env.CORREO_API_KEY ?? '').trim();
  if (!apiKey) return null;
  const elegido = (process.env.CORREO_PROVEEDOR ?? '').trim().toLowerCase();
  // Resend usa claves que empiezan por «re_»; Brevo, por «xkeysib-». Si no se indica, se deduce de la clave.
  const proveedor = elegido || (apiKey.startsWith('re_') ? 'resend' : 'brevo');
  if (!PROVEEDORES.includes(proveedor)) return null;
  return { proveedor, apiKey };
}

export const correoConfigurado = () => leerConfigCorreo() !== null;
