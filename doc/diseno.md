# Diseño · Comanda de papel

> Elegido por el equipo el 16/12/2026: estilo comanda de papel, móvil claro y cocina oscura, azul boli, y un dibujo sencillo por plato en lugar de fotos.
> Muestra para abrir en el navegador: [muestra-diseno.html](trabajo/muestra-diseno.html). Los dibujos están en [platos/](platos/).

## 0. Estilo Trattoria (17/12/2026): manda sobre lo que diga el resto

Toda la app cambia de estilo, inspirado en lafamigliarestaurantes.com. Los valores que valen son los de `frontend/src/index.css`; los de las secciones 2 a 7 quedan como historia donde no coincidan.

- **Color:** fondo crema `#FFFBF4`, texto y elementos activos en marrón `#462C29`, botones que hay que pulsar en amarillo `#FFE664` con texto marrón, cocina y barra del pedido en carbón `#1C1C1C`. El rojo `#D01B22` sigue siendo solo para alergias.
- **Nombres:** `boli` es ahora el marrón de la marca, `sol` el amarillo y `boligrafo` el azul de la nota que escribe el cliente.
- **Letra:** Archivo ancha, fina y en mayúsculas en los títulos (`titular`); Archivo normal en el texto; Gochi Hand solo en la nota. En la portada, «A la mesa» va en Bricolage Grotesque estrecha y muy gruesa (`letras-cartel`).
- **Formas:** botones en píldora, fotos redondas, platos separados por una línea en vez de tarjetas.
- **Cabecera de la carta:** foto de un plato del local teñida con el color que elige el restaurante. Sin fotos, el color liso.
- **Personal:** panel, carta, ajustes y TPV pasan a claro. Solo la cocina y la barra siguen oscuras.
- **Modo oscuro:** lo cambia `BotonTema.jsx` (sol y luna) y se recuerda en el dispositivo; se arranca en claro. Solo cambian los valores de los colores en `:root[data-tema='oscuro']` de `index.css`. Lo que va sobre amarillo o blanco conserva el texto marrón; cocina y barra no cambian.
- **Movimiento:** titular línea a línea, fotos que se relevan, plato que gira, cintas, comanda que cae, círculo rojo, cifras que cuentan y barras que crecen. Todo respeta `prefers-reduced-motion`.
- **Capturas y mapa:** «Cómo funciona» enseña capturas reales (`frontend/public/capturas/`); hay que rehacerlas si cambia el diseño. El mapa de 300 locales lleva la nota «Locales de ejemplo para la demo».
- **Fotos:** las de la portada están en `frontend/public/fotos/` y sus autores se citan en el pie.

## 1. Dirección estética

La app parece el bloc de comandas de un camarero. **Lo que dice el restaurante va en letra de imprenta; lo que escribe el cliente va a boli azul.** Todo lo demás es tranquilo, para que lo único que grite sea la alergia, rodeada en rojo.

**Sensación:** cercana y clara, "aquí me han leído la nota".

**Regla principal: el rojo significa alergia y nada más.** No se usa en botones normales, errores de conexión, precios ni decoración.

### De dónde sale

Webs vistas en tamaño móvil el 16/12/2026: Honest Greens, Goiko, Lateral, La Tagliatella, Sala de Despiece, Grosso Napoletano y Fismuler. Es una muestra pequeña, no un estudio.

| Lo que se repite | Qué hacemos |
|---|---|
| Base neutra y un solo color fuerte; en Goiko, La Tagliatella y Lateral ese acento es rojo | Base neutra y azul boli. El rojo queda libre para la alergia |
| La letra lleva la personalidad | Titulares estrechos y la nota a mano |
| Foto grande en la mayoría | Dibujo a boli de cada plato |
| Pedir o reservar siempre a mano | "Revisar pedido" fijo abajo |
| En las cuatro cartas vistas (Honest Greens, Goiko, Lateral y La Tagliatella), los alérgenos están en otro enlace, botón o tabla | Los alérgenos van **en la misma línea del plato** |

## 2. Paleta

| Uso | Nombre | Hex |
|---|---|---|
| Principal | `boli` | `#1F3FBF` |
| Principal al pasar o pulsar | `boli-fuerte` | `#17309A` |
| Acento (fondo de etiquetas y selección) | `boli-claro` | `#DDE5FF` |
| Fondo, como una barra de zinc | `barra` | `#E4E9EE` |
| Superficie | `papel` | `#FFFFFF` |
| Borde decorativo | `linea` | `#B9C3D0` |
| Borde de campos y controles | `control` | `#6B7A93` |
| Texto | `tinta` | `#16213D` |
| Texto suave | `tinta-suave` | `#4D5A78` |
| Éxito: **solo** el estado "Listo" | `exito` | `#0F6B50` |
| Aviso "revisar", como la copia amarilla del bloc | `revisar` | `#FFE08A` |
| Borde del aviso "revisar" | `revisar-borde` | `#8A5A00` |
| Error de la app (conexión, formulario) | `tinta` | `#16213D` |
| **Alergia** | `alergia` | `#D01B22` |
| Fondo de etiqueta de alergia | `alergia-claro` | `#FDEBEB` |
| Cocina: fondo, ficha, borde, texto, texto suave, foco | `cocina*`, `foco-cocina` | `#0E1730`, `#1C2949`, `#6F80AB`, `#F3F6FB`, `#B5C0D8`, `#9DB4FF` |

- El verde nunca acompaña a un plato ni a un alérgeno: se leería como "es seguro".
- Los errores de la app van en tinta, no en rojo, para no confundirse con una alergia.

### `src/index.css`, listo para pegar

Compilado y probado con Tailwind v4.3.5.

```css
@import "tailwindcss";

@theme {
  --color-boli: #1f3fbf;
  --color-boli-fuerte: #17309a;
  --color-boli-claro: #dde5ff;
  --color-barra: #e4e9ee;
  --color-papel: #ffffff;
  --color-linea: #b9c3d0;
  --color-control: #6b7a93;
  --color-tinta: #16213d;
  --color-tinta-suave: #4d5a78;
  --color-exito: #0f6b50;
  --color-revisar: #ffe08a;
  --color-revisar-borde: #8a5a00;
  --color-alergia: #d01b22;
  --color-alergia-claro: #fdebeb;
  --color-cocina: #0e1730;
  --color-cocina-ficha: #1c2949;
  --color-cocina-borde: #6f80ab;
  --color-cocina-texto: #f3f6fb;
  --color-cocina-suave: #b5c0d8;
  --color-foco-cocina: #9db4ff;

  --font-sans: "Archivo", "Arial", sans-serif;
  --font-boli: "Gochi Hand", "Segoe Print", cursive;

  --text-nota: 1.5rem;
  --text-nota--line-height: 1.3;
  --text-titulo: 1.75rem;
  --text-titulo--line-height: 1.1;

  --ease-papel: cubic-bezier(0.2, 0.8, 0.2, 1);
}

@layer base {
  html { font-size-adjust: from-font; }
  body { @apply bg-barra text-tinta font-sans antialiased; }
  :focus-visible { outline: 3px solid var(--color-boli); outline-offset: 2px; }
  .cocina :focus-visible { outline-color: var(--color-foco-cocina); }
  .cocina .bg-alergia :focus-visible { outline-color: #fff; }
}

/* Hoja del bloc: borde inferior cortado en picos */
@utility hoja {
  background: var(--color-papel);
  padding-bottom: 1.75rem;
  mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%;
}

@utility titular {
  font-stretch: 75%;
  font-weight: 750;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

/* Círculo rojo a boli alrededor de la alergia. El <svg> va dentro, con pathLength="1" */
@utility rodeado {
  position: relative;
  display: inline-block;
  color: var(--color-alergia);
  & > svg {
    position: absolute;
    inset: -0.2em -0.45em;
    width: calc(100% + 0.9em);
    height: calc(100% + 0.4em);
    overflow: visible;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.5;
    stroke-linecap: round;
    pointer-events: none;
  }
  & > svg path {
    vector-effect: non-scaling-stroke;
    stroke-dasharray: 1;
    @media (prefers-reduced-motion: no-preference) {
      animation: rodear 450ms var(--ease-papel) 150ms backwards;
    }
  }
}
@keyframes rodear { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }

/* Comanda que entra en cocina */
@utility entra {
  @media (prefers-reduced-motion: no-preference) {
    animation: entrar 320ms var(--ease-papel) backwards;
  }
}
@keyframes entrar { from { translate: 0 -24px; opacity: 0; } }
```

`font-size-adjust` mantiene el tamaño del texto si la fuente tarda o no carga. En navegadores antiguos se ignora sin romper nada.

## 3. Tipografía

| Fuente | Para qué |
|---|---|
| **Archivo** | Toda la interfaz. En titulares, estrecha (`titular`) |
| **Gochi Hand** | **Solo** la nota literal del cliente: al escribirla, en la revisión y en cocina |

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&family=Gochi+Hand&display=swap">
```

| Elemento | Móvil | Cocina |
|---|---|---|
| Título de pantalla | `titular text-titulo` (28 px) | `titular text-4xl` (36 px) |
| Mesa en la comanda | — | `titular text-4xl` |
| Nombre de plato | `text-lg font-bold` (18 px) | `text-2xl font-bold` (24 px) |
| Texto | `text-base` (16 px) | `text-xl` (20 px) |
| Nota del cliente | `font-boli text-nota` (24 px) | `font-boli text-nota` |
| Mínimo permitido | 14 px | 18 px |

Precios, horas y cifras llevan `tabular-nums`. Los precios van con coma y "€": `15,00 €`.

## 4. Componentes

| Componente | Clases de Tailwind |
|---|---|
| Botón principal | `min-h-12 w-full rounded-lg bg-boli px-5 text-lg font-bold text-white hover:bg-boli-fuerte active:translate-y-px disabled:bg-linea disabled:text-tinta` |
| Botón secundario | `min-h-12 w-full rounded-lg border-2 border-boli bg-papel px-5 text-lg font-bold text-boli hover:bg-boli-claro` |
| Botón de cocina | `min-h-14 w-full rounded-lg bg-cocina-texto text-xl font-bold text-tinta hover:bg-white disabled:bg-cocina-ficha disabled:text-cocina-suave` |
| "Aviso visto" y acción principal en comanda roja | `min-h-14 w-full rounded-lg bg-white text-xl font-bold text-alergia` |
| Acción secundaria en comanda roja | `min-h-14 w-full rounded-lg border-2 border-white text-xl font-bold text-white` |
| Desactivado en comanda roja | `min-h-14 w-full rounded-lg border-2 border-dashed border-white text-xl font-semibold text-white` y debajo el motivo: "Marca antes el aviso como visto" |
| Hoja del pedido (revisión y estado) | `hoja px-4 pt-5` |
| Fila de la carta | `flex items-center gap-3 rounded-lg bg-papel p-3` |
| Campo de la nota | `min-h-24 w-full rounded-lg border-2 border-control bg-papel p-3 font-boli text-nota text-boli placeholder:text-tinta-suave` |
| Otros campos | `min-h-12 w-full rounded-lg border-2 border-control bg-papel px-3 text-base text-tinta placeholder:text-tinta-suave` |
| Barra superior | `flex items-center justify-between px-4 py-3` |
| Categorías de la carta | `sticky top-0 z-10 flex gap-2 overflow-x-auto bg-barra px-4 py-2` |
| Barra de pedido | `sticky bottom-0 z-10 border-t-2 border-linea bg-papel p-3` |
| Etiqueta de cambio | `inline-flex min-h-8 items-center rounded-md bg-boli-claro px-2.5 font-semibold text-boli` |
| Etiqueta de alergia | `inline-flex min-h-8 items-center gap-1.5 rounded-md border-2 border-alergia bg-alergia-claro px-2.5 font-bold text-alergia` |
| **Aviso de alergia** | `flex gap-3 rounded-lg bg-alergia p-4 text-lg font-bold text-white`, con icono y `role="alert"` |
| Comanda con aviso | `entra rounded-lg bg-alergia p-4 text-white` |
| Comanda normal | `entra rounded-lg border-2 border-cocina-borde bg-cocina-ficha p-4` |
| Nota en una comanda | `rounded-md bg-papel p-3 font-boli text-nota text-boli` |
| Línea "revisar" | `rounded-md border-2 border-revisar-borde bg-revisar p-3 font-semibold text-tinta` |
| Estado vacío | `px-6 py-12 text-center text-tinta-suave`, con una acción. Cocina: "Sin comandas. Las nuevas aparecen aquí solas." |
| Cargando | `rounded-lg bg-linea motion-safe:animate-pulse`, con la forma de la fila real |
| Error de la app | `flex items-center gap-3 rounded-lg bg-tinta p-3 font-semibold text-white`: "Sin conexión, reintentando" |

- La raíz de `/cocina` lleva `cocina min-h-dvh bg-cocina text-cocina-texto`. La clase `cocina` cambia el color del foco.
- `/panel` usa el modo claro. Barras de rentabilidad en `bg-boli` sobre `bg-boli-claro`, con la cifra escrita al lado.
- **Ingrediente y trazas no se ven igual en el móvil:** `ingrediente` va en bloque rojo lleno; `trazas` y `no_consta`, con `border-2 border-alergia bg-alergia-claro text-alergia`. En cocina la comanda es roja en los tres casos, como manda el plan.
- En una comanda roja, la línea "revisar" conserva su fondo amarillo.

**Marca roja sobre la nota:** la palabra detectada va dentro de `rodeado`. Solo se usa en detecciones con `inicio` y `fin` y sin corregir. Si la palabra parte la línea, `rodeado` ya la mantiene entera.

```html
<span class="rodeado">marisco
  <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <path pathLength="1" d="M18 7C45-1 92 2 97 18c4 15-35 21-58 19C15 35 1 28 4 17 7 8 30 3 60 5"/>
  </svg>
</span>
```

## 5. Movimiento

Solo tres momentos, y todos explican algo:

| Cuándo | Qué | Duración |
|---|---|---|
| Se revisa la nota | Un trazo rojo rodea la alergia (`rodeado`) | 450 ms, con 150 ms de espera |
| Entra una comanda en cocina | Baja 24 px, como colgada en el riel (`entra`) | 320 ms |
| Cocina pide otro plato | La hoja del móvil baja con el mensaje nuevo (`entra`) | 320 ms |

- Curva `ease-papel`. Los botones solo bajan 1 px al pulsar.
- Las animaciones viven dentro de `prefers-reduced-motion: no-preference`. Sin movimiento se ve directamente el resultado final.
- `entra` se aplica una vez por comanda, con `key={codigo}`: la consulta de cada 2 s no debe repetirla.
- Nada parpadea.

## 6. Iconos y dibujos

**Iconos:** `lucide-react`, trazo 2, siempre junto a un texto. Alergia `TriangleAlert`, revisar `NotebookPen`, asistente `MessageCircleQuestion`, visto `Check`.

**Dibujos:** uno por plato en `doc/platos/{id}.svg`, con el mismo `id` que el seed.

1. Copiar la carpeta a `frontend/public/platos/`.
2. Usarlos así: `<img src={`/platos/${plato.id}.svg`} alt="" width="64" height="64" loading="lazy" className="size-16 shrink-0">`. En HojaPlato, `size-32`.
3. `alt=""` porque el nombre ya está al lado.

**Si se añade o se cambia uno:** lienzo de 96 × 96, línea `#1F3FBF` de 2,2 con puntas redondas, sin color de relleno. Se dibuja desde cero, sin calcar fotos ajenas.

**Un dibujo no es una ficha.** No se dibuja nada que no esté en la ficha del plato, y tampoco sirve para deducir alérgenos:
- El arroz de setas **no** enseña la gamba: en la demo se dice que el nombre no da ninguna pista, y el dibujo tampoco debe darla. Los alérgenos están escritos justo al lado.
- La tarta del día es una campana cerrada con una interrogación, porque su ficha no consta.

## 7. Boceto de la pantalla principal

```
MÓVIL (claro)                        COCINA (oscura)
+--------------------------------+  +------------------------------------+
| La Comanda  Mesa 4 [Alergias 0]|  | Cocina                             |
|+------------------------------+|  | Recibido           Preparando      |
|| Revisa tu pedido             ||  | +----ROJO-------+  +------------+  |
|| - - - - - - - - - - - - - -  ||  | | Mesa 4  13:42 |  | Mesa 7     |  |
|| (dibujo) Arroz meloso  15,00 ||  | | ! Alergia a   |  | 1 Entrecot |  |
||  ~sin cebolla, es~           ||  | | crustáceos:   |  | [ Listo ]  |  |
||  ~alérgica al (marisco)~     ||  | | fumet de gamba|  +------------+  |
|| Cambios  [sin cebolla]       ||  | | 1 Arroz meloso|                  |
|| Alergias [crustáceos][molus.]||  | | sin cebolla   |                  |
|| [Recordar para las próximas] ||  | | ~nota a boli~ |                  |
|| ######## ROJO ############## ||  | | [Aviso visto] |                  |
|| ! La ficha indica crustáceos ||  | +---------------+                  |
|| [ Enviar con aviso a cocina ]||  | +---------------+                  |
|| [ Cambiar de plato          ]||  | | Mesa 11 13:40 |                  |
|+v-v-v-v-v-v-v-v-v-v-v-v-v-v-v-+|  | +---------------+                  |
+--------------------------------+  +------------------------------------+
 ~así~ = letra a boli     (así) = rodeado en rojo
```

## 8. Prohibido

- Rojo fuera de la alergia. Verde, marcas de visto o escudos junto a un plato.
- "Seguro", "apto" o "sin alérgenos".
- Letra a boli en precios, botones, alérgenos o avisos.
- Transmitir un aviso solo con color: siempre icono y texto.
- Emojis como iconos. Fotos sin licencia o sin citar a su autor.
- Gradientes de adorno y cristal esmerilado.
- Texturas de papel, manchas o grapas: el bloc se entiende con la letra y el borde cortado.
- Etiquetas pequeñas en mayúsculas encima de los títulos.
- Ventanas emergentes al entrar.
