import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { nombresDe } from './formato.js'

// F35: la carta del cliente en español o en inglés. Solo la interfaz y los alérgenos;
// los platos, las notas y las respuestas del servidor siguen en español.
// Regla N13: ningún texto dice que un plato no tiene riesgo (ni en inglés).
const CLAVE = 'comanda:idioma'
export const IDIOMAS = [['es', 'ES', 'Español'], ['en', 'EN', 'English']]

const ALERGENOS_EN = {
  gluten: 'gluten', crustaceos: 'crustaceans', huevos: 'eggs', pescado: 'fish', cacahuetes: 'peanuts', soja: 'soy', leche: 'milk',
  frutos_cascara: 'tree nuts', apio: 'celery', mostaza: 'mustard', sesamo: 'sesame', sulfitos: 'sulphites', altramuces: 'lupin', moluscos: 'molluscs',
}

export const TEXTOS = {
  es: {
    mesa: (n) => `Mesa ${n}`,
    mesaNoExiste: 'Esta mesa no existe. Pide ayuda al personal',
    sinConexion: 'Sin conexión, reintentando',
    escaneaQr: 'Puedes ver la carta, pero para pedir o llamar al camarero escanea el QR de tu mesa.',
    idioma: 'Idioma',
    misAlergias: (n) => `Mis alergias: ${n}`,
    tituloAlergias: 'Mis alergias',
    modoSinIA: 'Modo sin IA',
    laMesa: 'La mesa',
    cintaAlergias: 'Mesa con alergia a:',
    cambiar: 'Cambiar',
    // F26
    preguntaInicial: '¿Alguien de la mesa tiene alguna alergia?',
    preguntaInicialTexto: 'Te diremos en cada plato lo que indica su ficha sobre tus alérgenos.',
    ningunaAlergia: 'No, ninguna',
    marcarAlergias: 'Sí, marcarlas',
    // Carta
    categorias: 'Categorías',
    cargandoCarta: 'Cargando la carta',
    preguntar: 'Preguntar',
    noConsta: 'No consta, pregunta en cocina',
    noIndicaTus: 'La ficha no indica tus alérgenos',
    contiene: (x) => `Contiene ${x}`,
    puedeContener: (x) => `Puede contener ${x}`,
    trazas: 'Trazas',
    agotado: 'Agotado',
    eligeSustituto: (nombre) => `Elige el plato que sustituye a ${nombre}. La nota se conserva.`,
    noCambiarlo: 'No cambiarlo',
    pie: 'Si tienes una alergia, díselo también al camarero.',
    // Menú del día (F33)
    menuDia: 'Menú del día',
    elegirMenu: 'Elegir menú',
    primero: 'Primero',
    segundo: 'Segundo',
    postre: 'Postre',
    opcional: 'opcional',
    sinPostre: 'Sin postre',
    notaDe: (curso) => `Nota para cocina (${curso.toLowerCase()})`,
    eligePrimeroYSegundo: 'Elige primero y segundo',
    anadirMenu: 'Añadir menú',
    maxMenus: 'Como mucho 5 menús por ronda',
    // Ficha del plato
    ingredientes: 'Ingredientes',
    alergenos: 'Alérgenos',
    trazasTitulo: 'Puede contener (trazas)',
    fichaNoIndica14: 'La ficha no indica ninguno de los 14',
    consultaPersonal: 'Consulta al personal si tienes alguna alergia',
    notaCocina: 'Nota para cocina',
    notaAyuda: 'Cambios o alergias, hasta 200 caracteres.',
    notaEjemplo: 'Ejemplo: sin cebolla',
    cantidad: 'Cantidad',
    quitarUno: 'Quitar uno',
    anadirUno: 'Añadir uno',
    anadir: 'Añadir',
    guardar: 'Guardar',
    cerrar: 'Cerrar',
    hecho: 'Hecho',
    alergiasAyuda: 'Se aplican a todos los platos de la ronda y se guardan en este móvil.',
    // Barra de pedido
    platos: (n) => `${n} ${n === 1 ? 'plato' : 'platos'}`,
    menus: (n) => `${n} ${n === 1 ? 'menú' : 'menús'}`,
    revisarPedido: 'Revisar pedido',
    // Revisión
    revisaTuPedido: 'Revisa tu pedido',
    leyendoNota: 'Leyendo tu nota y la ficha de cada plato',
    revisarDeNuevo: 'Revisar de nuevo',
    volverCarta: 'Volver a la carta',
    editar: 'Editar',
    quitar: 'Quitar',
    cambios: 'Cambios',
    alergias: 'Alergias',
    loHaEntendidoIA: ' · Lo ha entendido la IA',
    marcadoEnLista: 'Marcado en tu lista',
    noEsAlergia: 'No es una alergia',
    deshacer: 'Deshacer',
    sinEntender: 'No hemos entendido toda la nota. Llegará a cocina tal cual, para revisar',
    cambiarPlato: 'Cambiar de plato',
    recordar: 'Recordar para las próximas rondas',
    recordadas: (x) => `Recordadas en este móvil: ${x}`,
    sinIdentificar: 'Esta alergia no se puede recordar. Escríbela en cada ronda',
    total: 'Total',
    enviarConAviso: 'Enviar con aviso a cocina',
    enviarPedido: 'Enviar pedido',
    anadirMas: 'Añadir más platos',
    errorRevisar: 'No se ha podido revisar el pedido. Inténtalo de nuevo.',
    errorAgotado: 'Uno de los platos se ha agotado. Quítalo o cámbialo por otro.',
    errorCambio: 'No se ha podido guardar el cambio. Inténtalo de nuevo.',
    errorEnviar: 'No se ha podido enviar el pedido. Inténtalo de nuevo.',
    // Estado de las rondas
    tusRondas: 'Tus rondas',
    tuRondaDeLas: 'Tu ronda de las',
    etapas: { recibido: 'Recibido', preparando: 'En preparación', listo: 'Listo', servido: 'Servido' },
    anulado: 'Cocina te pide que elijas otro plato. Esta ronda no se preparará.',
    avisoVisto: 'Cocina ha visto tu aviso',
    avisoVistoDe: (x) => `Cocina ha visto tu aviso de ${x}`,
    pedirOtraRonda: 'Pedir otra ronda',
    // Asistente
    asistenteTitulo: 'Pregunta por un alérgeno',
    tuPregunta: 'Tu pregunta',
    ejemplos: 'Ejemplos',
    consultando: 'Consultando la ficha',
    conIA: 'Con IA',
    sinIA: 'Sin IA',
    errorConsulta: 'No se ha podido consultar. Inténtalo de nuevo.',
    respuestasEnEspanol: '',
    // La mesa (F34)
    laMesaAyuda: 'Lo pedido hoy por toda la mesa, desde todos los móviles.',
    mesaVacia: 'Todavía no hay nada pedido en esta mesa.',
    cargandoMesa: 'Cargando lo pedido en la mesa',
    llamarCamarero: 'Llamar al camarero',
    pedirCuenta: 'Pedir la cuenta',
    avisado: (h) => `Avisado a las ${h}`,
    errorLlamar: 'No se ha podido avisar. Inténtalo de nuevo.',
    // Sesión de mesa (etapa 10)
    uniendoMesa: 'Conectando con tu mesa…',
    mesaCerradaTitulo: 'La mesa aún no está abierta',
    mesaCerradaTexto: 'Pide al camarero que la abra. Mientras tanto, puedes ver la carta.',
    mesaCerradaOtraVez: 'Todavía sigue cerrada. Avisa al camarero y vuelve a probar.',
    reintentarMesa: 'Ya está abierta, reintentar',
    comprobandoMesa: 'Comprobando…',
    sesionTerminadaTitulo: 'Mesa cerrada. ¡Gracias por tu visita!',
    sesionTerminadaTexto: 'Para volver a pedir, escanea el QR de tu mesa.',
    errorUnirseTitulo: 'No hemos podido conectar con tu mesa',
    errorUnirseTexto: 'Revisa la conexión y vuelve a probar. La carta se puede ver igual.',
    reintentar: 'Reintentar',
    noPuedesPedir: 'Para pedir, la mesa tiene que estar abierta.',
  },
  en: {
    mesa: (n) => `Table ${n}`,
    mesaNoExiste: 'This table does not exist. Please ask the staff',
    sinConexion: 'No connection, retrying',
    escaneaQr: 'You can browse the menu, but to order or call the waiter, scan the QR code on your table.',
    idioma: 'Language',
    misAlergias: (n) => `My allergies: ${n}`,
    tituloAlergias: 'My allergies',
    modoSinIA: 'AI off',
    laMesa: 'Our table',
    cintaAlergias: 'Table allergic to:',
    cambiar: 'Change',
    preguntaInicial: 'Does anyone at the table have a food allergy?',
    preguntaInicialTexto: 'On every dish we will tell you what its recipe card says about your allergens.',
    ningunaAlergia: 'No, none',
    marcarAlergias: 'Yes, mark them',
    categorias: 'Categories',
    cargandoCarta: 'Loading the menu',
    preguntar: 'Ask',
    noConsta: 'Not on record, ask the kitchen',
    noIndicaTus: 'Not listed in the recipe card',
    contiene: (x) => `Contains ${x}`,
    puedeContener: (x) => `May contain ${x}`,
    trazas: 'Traces',
    agotado: 'Sold out',
    eligeSustituto: (nombre) => `Choose the dish that replaces ${nombre}. Your note is kept.`,
    noCambiarlo: 'Keep it',
    pie: 'If you have an allergy, please tell the waiter too.',
    menuDia: 'Set menu of the day',
    elegirMenu: 'Choose your menu',
    primero: 'Starter',
    segundo: 'Main',
    postre: 'Dessert',
    opcional: 'optional',
    sinPostre: 'No dessert',
    notaDe: (curso) => `Note for the kitchen (${curso.toLowerCase()})`,
    eligePrimeroYSegundo: 'Choose a starter and a main',
    anadirMenu: 'Add menu',
    maxMenus: 'Up to 5 menus per round',
    ingredientes: 'Ingredients',
    alergenos: 'Allergens',
    trazasTitulo: 'May contain (traces)',
    fichaNoIndica14: 'The recipe card lists none of the 14',
    consultaPersonal: 'Ask the staff if you have any allergy',
    notaCocina: 'Note for the kitchen',
    notaAyuda: 'Changes or allergies, up to 200 characters. The kitchen reads Spanish.',
    notaEjemplo: 'Example: sin cebolla (no onion)',
    cantidad: 'Quantity',
    quitarUno: 'One less',
    anadirUno: 'One more',
    anadir: 'Add',
    guardar: 'Save',
    cerrar: 'Close',
    hecho: 'Done',
    alergiasAyuda: 'They apply to every dish in the round and are saved on this phone.',
    platos: (n) => `${n} ${n === 1 ? 'dish' : 'dishes'}`,
    menus: (n) => `${n} ${n === 1 ? 'menu' : 'menus'}`,
    revisarPedido: 'Review order',
    revisaTuPedido: 'Review your order',
    leyendoNota: 'Reading your note and each recipe card',
    revisarDeNuevo: 'Review again',
    volverCarta: 'Back to the menu',
    editar: 'Edit',
    quitar: 'Remove',
    cambios: 'Changes',
    alergias: 'Allergies',
    loHaEntendidoIA: ' · Understood by the AI',
    marcadoEnLista: 'On your list',
    noEsAlergia: 'Not an allergy',
    deshacer: 'Undo',
    sinEntender: 'We did not understand the whole note. It will reach the kitchen as written, to be checked',
    cambiarPlato: 'Change dish',
    recordar: 'Remember for the next rounds',
    recordadas: (x) => `Remembered on this phone: ${x}`,
    sinIdentificar: 'This allergy cannot be remembered. Write it in every round',
    total: 'Total',
    enviarConAviso: 'Send with an alert to the kitchen',
    enviarPedido: 'Send order',
    anadirMas: 'Add more dishes',
    errorRevisar: 'We could not review the order. Please try again.',
    errorAgotado: 'One of the dishes has sold out. Remove it or pick another one.',
    errorCambio: 'We could not save the change. Please try again.',
    errorEnviar: 'We could not send the order. Please try again.',
    tusRondas: 'Your rounds',
    tuRondaDeLas: 'Your round at',
    etapas: { recibido: 'Received', preparando: 'Being prepared', listo: 'Ready', servido: 'Served' },
    anulado: 'The kitchen asks you to choose another dish. This round will not be prepared.',
    avisoVisto: 'The kitchen has seen your alert',
    avisoVistoDe: (x) => `The kitchen has seen your alert about ${x}`,
    pedirOtraRonda: 'Order another round',
    asistenteTitulo: 'Ask about an allergen',
    tuPregunta: 'Your question',
    ejemplos: 'Examples',
    consultando: 'Checking the recipe card',
    conIA: 'With AI',
    sinIA: 'Without AI',
    errorConsulta: 'We could not check. Please try again.',
    respuestasEnEspanol: 'Ask in Spanish: answers come from the Spanish recipe cards.',
    laMesaAyuda: 'Everything ordered today at this table, from every phone.',
    mesaVacia: 'Nothing has been ordered at this table yet.',
    cargandoMesa: 'Loading the table order',
    llamarCamarero: 'Call the waiter',
    pedirCuenta: 'Ask for the bill',
    avisado: (h) => `Notified at ${h}`,
    errorLlamar: 'We could not notify the staff. Please try again.',
    uniendoMesa: 'Connecting to your table…',
    mesaCerradaTitulo: 'This table is not open yet',
    mesaCerradaTexto: 'Ask the waiter to open it. Meanwhile, you can browse the menu.',
    mesaCerradaOtraVez: 'It is still closed. Let the waiter know and try again.',
    reintentarMesa: 'It is open now, try again',
    comprobandoMesa: 'Checking…',
    sesionTerminadaTitulo: 'Table closed. Thank you for your visit!',
    sesionTerminadaTexto: 'To order again, scan the QR code on your table.',
    errorUnirseTitulo: 'We could not connect to your table',
    errorUnirseTexto: 'Check your connection and try again. You can still browse the menu.',
    reintentar: 'Try again',
    noPuedesPedir: 'To order, the table has to be open.',
  },
}

const LISTAS = { es: new Intl.ListFormat('es'), en: new Intl.ListFormat('en') }

function valorDe(idioma, cambiar) {
  return {
    idioma,
    t: TEXTOS[idioma],
    cambiar,
    // `alergenos` es la lista de la carta: en español se usan sus nombres.
    nombres: (codigos, alergenos) =>
      idioma === 'en' ? codigos.map((c) => ALERGENOS_EN[c] ?? c) : nombresDe(codigos, alergenos),
    unir: (textos) => LISTAS[idioma].format(textos),
  }
}

export const ContextoIdioma = createContext(valorDe('es', () => {}))
export const useIdioma = () => useContext(ContextoIdioma)

function leerGuardado() {
  try {
    return localStorage.getItem(CLAVE) === 'en' ? 'en' : 'es'
  } catch {
    return 'es'
  }
}

// Lo usa la página de la mesa: guarda el idioma en el móvil y lo pone en <html lang>.
export function useIdiomaGuardado() {
  const [idioma, setIdioma] = useState(leerGuardado)
  useEffect(() => {
    const antes = document.documentElement.lang
    document.documentElement.lang = idioma
    return () => {
      document.documentElement.lang = antes
    }
  }, [idioma])
  return useMemo(() => valorDe(idioma, (nuevo) => {
    localStorage.setItem(CLAVE, nuevo)
    setIdioma(nuevo)
  }), [idioma])
}
