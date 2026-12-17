// El reinicio de la demo no existe en producción salvo que se permita con PERMITIR_REINICIO_DEMO=1.
export const reinicioDemoDisponible = () =>
  process.env.NODE_ENV !== 'production' || process.env.PERMITIR_REINICIO_DEMO === '1';
