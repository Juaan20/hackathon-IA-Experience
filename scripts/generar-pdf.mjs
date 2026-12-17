// Genera doc/La-Comanda-documentacion.pdf a partir de los Markdown de doc/.
// Ejecutar desde la raíz: npm run doc:pdf (usa el Chromium de Playwright).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'
import { chromium } from '@playwright/test'

const doc = fileURLToPath(new URL('../doc/', import.meta.url))
const partes = ['README.md', 'el-problema-y-la-solucion.md', 'como-ver-la-demo.md', 'arquitectura.md']

// Dentro del PDF no hay archivos a los que enlazar: los enlaces relativos quedan como texto.
marked.use({
  renderer: {
    link({ href, tokens }) {
      const texto = this.parser.parseInline(tokens)
      return /^https?:/.test(href) ? `<a href="${href}">${texto}</a>` : texto
    },
  },
})

const leer = (archivo) => {
  const md = readFileSync(doc + archivo, 'utf8')
  // El índice describe la carpeta; en el PDF suelto eso sobra.
  return archivo === 'README.md' ? md.split('\n## Qué hay en esta carpeta')[0] : md
}

const css = `
@page { size: A4; margin: 18mm 16mm }
body { font: 10.5pt/1.5 'Segoe UI', Arial, sans-serif; color: #222 }
section + section { break-before: page }
h1 { font-size: 21pt; border-bottom: 2px solid #462C29; padding-bottom: 4pt; color: #462C29 }
h2 { font-size: 14pt; margin-top: 18pt; color: #462C29; break-after: avoid }
table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9.5pt }
tr { break-inside: avoid }
th, td { border: 1px solid #bbb; padding: 3pt 6pt; vertical-align: top; text-align: left }
th { background: #f3ece4 }
code { font: 9pt Consolas, monospace; background: #f4f4f4; padding: 0 2pt }
pre { background: #f4f4f4; padding: 8pt; font-size: 8.5pt; white-space: pre-wrap; break-inside: avoid }
pre code { background: none; padding: 0 }
a { color: #462C29 }`

const cuerpo = partes.map((p) => `<section>${marked.parse(leer(p))}</section>`).join('\n')
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>La Comanda · documentación</title><style>${css}</style><body>${cuerpo}</body></html>`

const navegador = await chromium.launch()
const pagina = await navegador.newPage()
await pagina.setContent(html, { waitUntil: 'load' })
await pagina.pdf({ path: doc + 'La-Comanda-documentacion.pdf', format: 'A4', printBackground: true })
await navegador.close()
console.log('PDF generado en doc/La-Comanda-documentacion.pdf')
