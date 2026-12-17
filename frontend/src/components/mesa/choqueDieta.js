// Combinaciones poco habituales de dieta y alergias: un vegano no come leche ni huevos, así que
// marcarlos como alergia suele ser un despiste. No se bloquea: solo se avisa.
export const ALERGENOS_CHOQUE_VEGANO = ['leche', 'huevos']

export const choqueConVegano = (dieta, marcadas) =>
  dieta === 'vegano' ? ALERGENOS_CHOQUE_VEGANO.filter((c) => marcadas.includes(c)) : []
